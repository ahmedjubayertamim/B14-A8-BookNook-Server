
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";

const COLLECTION = "borrows";

export const getBorrowsCollection = () => {
  return getDB().collection(COLLECTION);
};

// Create borrowing record
export const createBorrow = async (borrowData) => {
  const result = await getBorrowsCollection().insertOne(borrowData);

  return getBorrowById(result.insertedId.toString());
};

// Find borrowing record by ID
export const getBorrowById = async (id) => {
  return getBorrowsCollection().findOne({
    _id: new ObjectId(id),
  });
};

// Get user's borrowing history
export const findBorrowsByUser = async (userId, options) => {
  const { page, limit } = options;
  const skip = (page - 1) * limit;

  const filter = { userId };

  const [borrows, total] = await Promise.all([
    getBorrowsCollection()
      .find(filter)
      .sort({ borrowedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    getBorrowsCollection().countDocuments(filter),
  ]);

  return {
    borrows,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

// Find active borrowing of a particular book
export const findActiveBorrow = async (userId, bookId) => {
  return getBorrowsCollection().findOne({
    userId,
    bookId,
    status: "borrowed",
  });
};

// Update borrowing record
export const updateBorrow = async (id, updateData) => {
  return getBorrowsCollection().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: updateData },
    { returnDocument: "after" }
  );
};

// Get all borrowing records (Admin)
export const findAllBorrows = async (options) => {
  const { page, limit } = options;
  const skip = (page - 1) * limit;

  const [borrows, total] = await Promise.all([
    getBorrowsCollection()
      .find({})
      .sort({ borrowedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    getBorrowsCollection().countDocuments(),
  ]);

  return {
    borrows,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};
