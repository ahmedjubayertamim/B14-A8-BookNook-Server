
import { ObjectId } from "mongodb";

import {
  findAllBooks,
  findBookById,
  findBooksByUser,
  createBook,
  updateBook,
  deleteBook,
} from "../models/bookModel.js";
import { getBorrowsCollection } from "../models/borrowModel.js";

const allowedFields = [
  "title",
  "author",
  "description",
  "category",
  "isbn",
  "coverImage",
  "publishedYear",
  "totalCopies",
  "availableCopies",
];

// VALIDATE BOOK DATA
const validateBook = (data, isUpdate = false) => {
  const errors = {};

  if (!isUpdate || data.title !== undefined) {
    if (typeof data.title !== "string" || !data.title.trim()) {
      errors.title = "Book title is required.";
    }
  }

  if (!isUpdate || data.author !== undefined) {
    if (typeof data.author !== "string" || !data.author.trim()) {
      errors.author = "Author is required.";
    }
  }

  if (!isUpdate || data.category !== undefined) {
    if (typeof data.category !== "string" || !data.category.trim()) {
      errors.category = "Category is required.";
    }
  }

  if (data.totalCopies !== undefined) {
    if (!Number.isInteger(data.totalCopies) || data.totalCopies < 1) {
      errors.totalCopies = "Total copies must be at least 1.";
    }
  }

  if (data.availableCopies !== undefined) {
    if (
      !Number.isInteger(data.availableCopies) ||
      data.availableCopies < 0
    ) {
      errors.availableCopies = "Available copies cannot be negative.";
    }
  }

  if (
    data.publishedYear !== undefined &&
    (!Number.isInteger(data.publishedYear) || data.publishedYear < 0)
  ) {
    errors.publishedYear = "Invalid published year.";
  }

  for (const field of ["description", "isbn", "coverImage"]) {
    if (data[field] !== undefined && typeof data[field] !== "string") {
      errors[field] = `${field} must be a string.`;
    }
  }

  return errors;
};

// SANITIZE BOOK DATA
const sanitizeBookData = (data) => {
  const result = {};

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      result[field] =
        typeof data[field] === "string"
          ? data[field].trim()
          : data[field];
    }
  }

  return result;
};

// GET ALL BOOKS
export const getBooks = async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
    );

    const filter = {};

    if (req.query.search) {
      const search = String(req.query.search).trim();

      if (search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Search query is too long.",
        });
      }

      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { author: { $regex: escaped, $options: "i" } },
        { isbn: { $regex: escaped, $options: "i" } },
      ];
    }

    if (req.query.category) {
      filter.category = String(req.query.category).trim();
    }

    const result = await findAllBooks(filter, { page, limit });

    return res.status(200).json({
      success: true,
      message: "Books retrieved successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Get books error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve books.",
    });
  }
};

// GET BOOKS CREATED BY LOGGED-IN USER
export const getMyBooks = async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
    );

    const result = await findBooksByUser(req.user.id, {
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Your books retrieved successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Get my books error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your books.",
    });
  }
};

// GET SINGLE BOOK
export const getBookById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID.",
      });
    }

    const book = await findBookById(id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: book,
    });
  } catch (error) {
    console.error("Get book error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve book.",
    });
  }
};

// CREATE BOOK
export const addBook = async (req, res) => {
  try {
    const data = sanitizeBookData(req.body);
    const errors = validateBook(data);

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

    const totalCopies = data.totalCopies ?? 1;
    const availableCopies = data.availableCopies ?? totalCopies;

    if (availableCopies > totalCopies) {
      return res.status(400).json({
        success: false,
        message: "Available copies cannot exceed total copies.",
      });
    }

    const bookData = {
      ...data,
      totalCopies,
      availableCopies,
      createdBy: req.user.id,
      createdByName: req.user.name || "",
      createdByEmail: req.user.email || "",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const book = await createBook(bookData);

    return res.status(201).json({
      success: true,
      message: "Book created successfully.",
      data: book,
    });
  } catch (error) {
    console.error("Create book error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create book.",
    });
  }
};

// UPDATE BOOK
export const editBook = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID.",
      });
    }

    const existingBook = await findBookById(id);

    if (!existingBook) {
      return res.status(404).json({
        success: false,
        message: "Book not found.",
      });
    }

    // Only owner or admin can edit
    if (
      existingBook.createdBy !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to edit this book.",
      });
    }

    const data = sanitizeBookData(req.body);

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    const errors = validateBook(data, true);

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

    const totalCopies = data.totalCopies ?? existingBook.totalCopies;

    const availableCopies =
      data.availableCopies ?? existingBook.availableCopies;
    const activeBorrows = await getBorrowsCollection().countDocuments({
      bookId: id,
      status: "borrowed",
    });

    if (
      availableCopies > totalCopies ||
      availableCopies < 0 ||
      totalCopies < availableCopies + activeBorrows
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Total copies must cover all available copies and active borrowings.",
      });
    }

    const updatedBook = await updateBook(id, {
      ...data,
      updatedAt: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: "Book updated successfully.",
      data: updatedBook,
    });
  } catch (error) {
    console.error("Update book error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update book.",
    });
  }
};

// DELETE BOOK
export const removeBook = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID.",
      });
    }

    const existingBook = await findBookById(id);

    if (!existingBook) {
      return res.status(404).json({
        success: false,
        message: "Book not found.",
      });
    }

    // Only owner or admin can delete
    if (
      existingBook.createdBy !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to delete this book.",
      });
    }

    const activeBorrows = await getBorrowsCollection().countDocuments({
      bookId: id,
      status: "borrowed",
    });

    if (activeBorrows > 0) {
      return res.status(409).json({
        success: false,
        message: "This book cannot be deleted while it is borrowed.",
      });
    }

    const result = await deleteBook(id);

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Book not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Book deleted successfully.",
    });
  } catch (error) {
    console.error("Delete book error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete book.",
    });
  }
};
