const redact = (message, uri) => {
  let safeMessage = String(message ?? "No error message provided.");

  if (uri) {
    safeMessage = safeMessage.replaceAll(uri, "[REDACTED MONGODB_URI]");

    const userInfo = uri.match(/^mongodb(?:\+srv)?:\/\/([^/?#]*)@/i)?.[1];

    if (userInfo) {
      const separatorIndex = userInfo.indexOf(":");
      const encodedUsername =
        separatorIndex === -1 ? userInfo : userInfo.slice(0, separatorIndex);
      const encodedPassword =
        separatorIndex === -1 ? "" : userInfo.slice(separatorIndex + 1);
      const decode = (value) => {
        try {
          return decodeURIComponent(value);
        } catch {
          return value;
        }
      };
      const credentials = [
        encodedUsername,
        encodedPassword,
        decode(encodedUsername),
        decode(encodedPassword),
      ];

      for (const credential of credentials) {
        if (credential) {
          safeMessage = safeMessage.replaceAll(credential, "[REDACTED]");
        }
      }
    }
  }

  return safeMessage.replace(
    /mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi,
    "mongodb://[REDACTED]"
  );
};

const describeError = (error, uri) => {
  const name = error?.name ?? "Error";
  const code = error?.codeName ?? error?.code;
  const details = redact(error?.message, uri);

  return `${name}${code ? ` (${code})` : ""}: ${details}`;
};

export const formatMongoErrorDetails = (error, uri) => {
  const lines = [];
  const seen = new Set();
  const addError = (label, currentError) => {
    if (!currentError || typeof currentError !== "object") {
      return;
    }

    const description = describeError(currentError, uri);
    const line = `${label}${description}`;

    if (!seen.has(line)) {
      seen.add(line);
      lines.push(line);
    }
  };

  let currentError = error;

  for (let depth = 0; currentError && depth < 5; depth += 1) {
    addError(depth === 0 ? "" : "Caused by: ", currentError);
    currentError = currentError.cause;
  }

  for (const [address, server] of error?.reason?.servers ?? []) {
    if (server.error) {
      addError(`${address}: `, server.error);
    }
  }

  return lines.join("\n");
};

export const redactMongoErrorMessage = redact;
