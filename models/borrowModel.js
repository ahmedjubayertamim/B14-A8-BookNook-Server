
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

// Find active borrowing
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

// Admin: Get all borrowing records with student information
export const findAllBorrows = async ({
  page = 1,
  limit = 10,
  search = "",
  status = "",
}) => {
  const db = getDB();

  const pipeline = [];

  if (status === "borrowed" || status === "returned") {
    pipeline.push({
      $match: { status },
    });
  }

  pipeline.push(
    {
      $addFields: {
        userObjectId: {
          $convert: {
            input: "$userId",
            to: "objectId",
            onError: null,
            onNull: null,
          },
        },
      },
    },
    {
      $lookup: {
        from: "user",
        localField: "userObjectId",
        foreignField: "_id",
        as: "student",
      },
    },
    {
      $unwind: {
        path: "$student",
        preserveNullAndEmptyArrays: true,
      },
    }
  );

  if (search.trim()) {
    const escaped = search.trim().replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    pipeline.push({
      $match: {
        $or: [
          { "student.name": { $regex: escaped, $options: "i" } },
          { "student.email": { $regex: escaped, $options: "i" } },
          { bookTitle: { $regex: escaped, $options: "i" } },
        ],
      },
    });
  }

  const countPipeline = [
    ...pipeline,
    { $count: "total" },
  ];

  const dataPipeline = [
    ...pipeline,
    { $sort: { borrowedAt: -1 } },
    { $skip: (page - 1) * limit },
    { $limit: limit },
    {
      $project: {
        _id: 1,
        userId: 1,
        bookId: 1,
        bookTitle: 1,
        bookImage: 1,
        status: 1,
        borrowedAt: 1,
        returnDate: 1,
        returnedAt: 1,
        studentName: "$student.name",
        studentEmail: "$student.email",
      },
    },
  ];

  const [countResult, borrows] = await Promise.all([
    db.collection(COLLECTION)
      .aggregate(countPipeline)
      .toArray(),

    db.collection(COLLECTION)
      .aggregate(dataPipeline)
      .toArray(),
  ]);

  const total = countResult[0]?.total || 0;

  return {
    borrows,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};
