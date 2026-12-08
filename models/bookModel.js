
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";

const COLLECTION = "books";

// Get Books Collection
export const getBooksCollection = () => {
  return getDB().collection(COLLECTION);
};

// Get All Books
export const findAllBooks = async (filter, options) => {
  const collection = getBooksCollection();

  const { page, limit } = options;
  const skip = (page - 1) * limit;

  const [books, total] = await Promise.all([
    collection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    collection.countDocuments(filter),
  ]);

  return {
    books,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

// Find Book By ID
export const findBookById = async (id) => {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  return getBooksCollection().findOne({
    _id: new ObjectId(id),
  });
};

// Create Book
export const createBook = async (bookData) => {
  const collection = getBooksCollection();

  const result = await collection.insertOne(bookData);

  return findBookById(result.insertedId.toString());
};

// Update Book
export const updateBook = async (id, updateData) => {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  return getBooksCollection().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: updateData },
    { returnDocument: "after" }
  );
};

// Delete Book
export const deleteBook = async (id) => {
  if (!ObjectId.isValid(id)) {
    return { deletedCount: 0 };
  }

  return getBooksCollection().deleteOne({
    _id: new ObjectId(id),
  });
};

// Get Books Created By a Specific User
export const findBooksByUser = async (userId, options) => {
  const collection = getBooksCollection();

  const { page, limit } = options;
  const skip = (page - 1) * limit;

  const filter = {
    createdBy: userId,
  };

  const [books, total] = await Promise.all([
    collection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    collection.countDocuments(filter),
  ]);

  return {
    books,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};
