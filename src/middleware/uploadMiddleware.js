import multer from "multer";

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 5
  }
});

export function uploadFiles(req, res, next) {
  uploader.array("files", 5)(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "Each file must be 10 MB or smaller."
          : error.code === "LIMIT_FILE_COUNT"
            ? "You can upload at most five files at once."
            : error.message;

      return res.status(400).json({
        status: "error",
        message
      });
    }

    next(error);
  });
}
