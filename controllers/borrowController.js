
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";
import {
  getBorrowsCollection,
  findBorrowsByUser,
  findAllBorrows,
} from "../models/borrowModel.js";

const PAGE_LIMIT = 10;

// BORROW BOOK
export const borrowBook = async (req, res) => {
  const { bookId, returnDate: requestedReturnDate } = req.body;
  const userId = req.user.id;

  if (!ObjectId.isValid(bookId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid book ID.",
    });
  }

  const returnDate = new Date(requestedReturnDate);
  const maxReturnDate = new Date();
  maxReturnDate.setDate(maxReturnDate.getDate() + 30);

  if (
    !requestedReturnDate ||
    Number.isNaN(returnDate.getTime()) ||
    returnDate <= new Date() ||
    returnDate > maxReturnDate
  ) {
    return res.status(400).json({
      success: false,
      message: "Choose a return date within the next 30 days.",
    });
  }

  const db = getDB();
  const session = db.client.startSession();

  try {
    let borrow;

    await session.withTransaction(async () => {
      const books = db.collection("books");
      const borrows = getBorrowsCollection();

      const existingBorrow = await borrows.findOne(
        {
          userId,
          bookId,
          status: "borrowed",
        },
        { session }
      );

      if (existingBorrow) {
        throw new Error("You have already borrowed this book.");
      }

      const book = await books.findOneAndUpdate(
        {
          _id: new ObjectId(bookId),
          availableCopies: { $gt: 0 },
        },
        {
          $inc: { availableCopies: -1 },
        },
        {
          returnDocument: "after",
          session,
        }
      );

      if (!book) {
        throw new Error("Book not found or no copies available.");
      }

      const borrowData = {
        userId,
        bookId,
        bookTitle: book.title,
        bookImage: book.coverImage || "",
        userEmail: req.user.email || "",
        status: "borrowed",
        borrowedAt: new Date(),
        returnDate,
        returnedAt: null,
      };

      const result = await borrows.insertOne(
        borrowData,
        { session }
      );

      borrow = {
        ...borrowData,
        _id: result.insertedId,
      };
    });

    return res.status(201).json({
      success: true,
      message: "Book borrowed successfully.",
      data: borrow,
    });

  } catch (error) {
    console.error("Borrow book error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to borrow book.",
    });

  } finally {
    await session.endSession();
  }
};

// GET MY BORROWS
export const getMyBorrows = async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(
        1,
        Number.parseInt(req.query.limit, 10) || PAGE_LIMIT
      )
    );

    const result = await findBorrowsByUser(
      req.user.id,
      { page, limit }
    );

    return res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    console.error("Get borrows error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve borrowing history.",
    });
  }
};

// RETURN BOOK
export const returnBook = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid borrowing ID.",
    });
  }

  const db = getDB();
  const session = db.client.startSession();

  try {
    await session.withTransaction(async () => {
      const borrows = getBorrowsCollection();
      const books = db.collection("books");

      const borrow = await borrows.findOneAndUpdate(
        {
          _id: new ObjectId(id),
          userId,
          status: "borrowed",
        },
        {
          $set: {
            status: "returned",
            returnedAt: new Date(),
          },
        },
        {
          returnDocument: "before",
          session,
        }
      );

      if (!borrow) {
        throw new Error(
          "Active borrowing record not found or already returned."
        );
      }

      const result = await books.updateOne(
        {
          _id: new ObjectId(borrow.bookId),
          $expr: { $lt: ["$availableCopies", "$totalCopies"] },
        },
        {
          $inc: { availableCopies: 1 },
        },
        { session }
      );

      if (result.matchedCount !== 1) {
        throw new Error("Original book record not found.");
      }
    });

    return res.status(200).json({
      success: true,
      message: "Book returned successfully.",
    });

  } catch (error) {
    console.error("Return book error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to return book.",
    });

  } finally {
    await session.endSession();
  }
};

// ADMIN: GET ALL BORROWS
export const getAllBorrows = async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(
        1,
        Number.parseInt(req.query.limit, 10) || PAGE_LIMIT
      )
    );

    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "").trim();

    if (search.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search query is too long.",
      });
    }

    if (status && !["borrowed", "returned"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid borrowing status.",
      });
    }

    const result = await findAllBorrows({
      page,
      limit,
      search,
      status,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    console.error("Get all borrows error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve borrowing records.",
    });
  }
};