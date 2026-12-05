
import "dotenv/config";
import { MongoClient } from "mongodb";
import { formatMongoErrorDetails } from "./mongo-error.js";

const connectionOptions = {
  serverSelectionTimeoutMS: 10000,
  connectTimeoutMS: 10000,
};

let client;
let database;

const hasTLSConnectionError = (error) => {
  const serverErrors = error?.reason?.servers;

  if (!serverErrors) {
    return false;
  }

  return [...serverErrors.values()].some(({ error: serverError }) => {
    let currentError = serverError;

    for (let depth = 0; currentError && depth < 4; depth += 1) {
      if (
        typeof currentError.code === "string" &&
        /^(ERR_SSL_|ERR_TLS_)/.test(currentError.code)
      ) {
        return true;
      }

      currentError = currentError.cause;
    }

    return false;
  });
};

const getConnectionErrorMessage = (error) => {
  if (error?.code === 18 || error?.codeName === "AuthenticationFailed") {
    return "MongoDB authentication failed. Check the database username and password in MONGODB_URI.";
  }

  if (hasTLSConnectionError(error)) {
    return "MongoDB TLS negotiation failed. Check the Atlas connection settings and whether your network or proxy allows TLS connections to the cluster.";
  }

  if (error?.name === "MongoServerSelectionError") {
    return "Could not reach MongoDB. Check that the Atlas cluster is available and your IP address is allowed in its network access list.";
  }

  return "MongoDB connection failed. Check MONGODB_URI and the Atlas connection settings.";
};

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing from environment variables.");
  }

  const dbName = process.env.DB_NAME?.trim();

  if (!dbName) {
    throw new Error("DB_NAME is missing from environment variables.");
  }

  try {
    client = new MongoClient(uri, connectionOptions);
    await client.connect();

    database = client.db(dbName);

    await database.command({ ping: 1 });

    console.log(`MongoDB connected successfully: ${dbName}`);

    return database;
  } catch (error) {
    database = undefined;
    throw new Error(
      `${getConnectionErrorMessage(error)}\n${formatMongoErrorDetails(error, uri)}`,
      { cause: error }
    );
  }
};

export const pingDB = async () => {
  if (!database) {
    throw new Error("Database is not connected.");
  }

  await database.command({ ping: 1 });
};

export const getDB = () => {
  if (!database) {
    throw new Error("Database is not connected.");
  }

  return database;
};

export const closeDB = async () => {
  if (client) {
    await client.close();
    client = undefined;
  }

  database = undefined;
};
