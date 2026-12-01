import { ErrorRequestHandler, Response } from "express";
import mongoose from "mongoose";
import { HTTPSTATUS } from "../config/http.config";
import { AppError } from "../utils/appError";
import { z, ZodError } from "zod";
import multer from "multer";
import { ErrorCodeEnum } from "../enums/error-code.enum";
import { config } from "../config/app.config";

const formatZodError = (res: Response, error: z.ZodError) => {
  const errors = error?.issues?.map((err) => ({
    field: err.path.join("."),
    message: err.message,
  }));
  return res.status(HTTPSTATUS.BAD_REQUEST).json({
    message: "Validation failed",
    errors,
    errorCode: ErrorCodeEnum.VALIDATION_ERROR,
  });
};

export const errorHandler: ErrorRequestHandler = (
  error,
  req,
  res,
  _next
): any => {
  if (config.NODE_ENV !== "test") {
    console.error(`Error Occurred on PATH: ${req.path} `, error);
  }

  if (error instanceof SyntaxError) {
    return res.status(HTTPSTATUS.BAD_REQUEST).json({
      message: "Invalid JSON format. Please check your request body.",
      errorCode: ErrorCodeEnum.VALIDATION_ERROR,
    });
  }

  if (error instanceof ZodError) {
    return formatZodError(res, error);
  }

  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "File exceeds maximum allowed size of 5 MB."
        : error.message;
    return res.status(HTTPSTATUS.BAD_REQUEST).json({
      message,
      errorCode: ErrorCodeEnum.VALIDATION_ERROR,
    });
  }

  if (error instanceof mongoose.Error.CastError) {
    return res.status(HTTPSTATUS.BAD_REQUEST).json({
      message: `Invalid ${error.path} identifier format`,
      errorCode: ErrorCodeEnum.VALIDATION_ERROR,
    });
  }

  if ((error as { code?: number })?.code === 11000) {
    return res.status(HTTPSTATUS.CONFLICT).json({
      message: "A record with this value already exists.",
      errorCode: ErrorCodeEnum.VALIDATION_ERROR,
    });
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      message: error.message,
      errorCode: error.errorCode,
    });
  }

  return res.status(HTTPSTATUS.INTERNAL_SERVER_ERROR).json({
    message: "Internal Server Error",
    ...(config.NODE_ENV !== "production" && {
      error: error?.message || "Unknown error occurred",
    }),
  });
};
