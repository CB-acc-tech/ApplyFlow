import mongoose from 'mongoose';
import { env } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  // Malformed JSON body
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON in request body.',
      },
    });
  }

  // Payload too large
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload is too large.',
      },
    });
  }

  // Operational AppError
  if (err?.isOperational) {
    const errorPayload = {
      code: err.code || 'APP_ERROR',
      message: err.message,
    };
    if (err.fields) {
      errorPayload.fields = err.fields;
    }
    return res.status(err.statusCode || 500).json({
      success: false,
      error: errorPayload,
    });
  }

  // Mongoose invalid ObjectId
  if (err instanceof mongoose.Error.CastError && err.kind === 'ObjectId') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Invalid identifier format.',
      },
    });
  }

  // Mongoose schema validation error
  if (err instanceof mongoose.Error.ValidationError) {
    const fields = {};
    for (const [key, value] of Object.entries(err.errors)) {
      fields[key] = value.message;
    }
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please correct the highlighted fields.',
        fields,
      },
    });
  }

  // MongoDB duplicate key error (E11000)
  if (err?.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0];
    const message =
      duplicateField === 'email'
        ? 'An account with this email already exists.'
        : 'A duplicate record already exists.';
    return res.status(409).json({
      success: false,
      error: {
        code: 'DUPLICATE_RESOURCE',
        message,
        ...(duplicateField ? { fields: { [duplicateField]: message } } : {}),
      },
    });
  }

  // Unexpected server errors
  if (!env.isTest) {
    console.error('[ErrorHandler]', err);
  }

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred. Please try again.',
    },
  });
}
