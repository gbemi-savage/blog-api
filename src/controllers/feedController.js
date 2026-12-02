import prisma from "../lib/prisma.js";

export async function getFeed(req, res, next) {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
    const sort = req.query.sort ?? "latest";
    const search = String(req.query.q ?? "").trim();

    // Validate pagination
    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({
        status: "error",
        message: "Page must be a positive integer."
      });
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      return res.status(400).json({
        status: "error",
        message: "Limit must be an integer between 1 and 50."
      });
    }

    // Only allow supported sorting options
    const sortOptions = {
      latest: [
        { publishedAt: "desc" },
        { createdAt: "desc" }
      ],
      oldest: [
        { publishedAt: "asc" },
        { createdAt: "asc" }
      ],
      mostCommented: [
        { comments: { _count: "desc" } },
        { publishedAt: "desc" }
      ]
    };

    if (!Object.hasOwn(sortOptions, sort)) {
      return res.status(400).json({
        status: "error",
        message: "Sort must be latest, oldest, or mostCommented."
      });
    }

    if (search.length > 100) {
      return res.status(400).json({
        status: "error",
        message: "Search query cannot exceed 100 characters."
      });
    }

    const where = {
      published: true,
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { content: { contains: search, mode: "insensitive" } }
            ]
          }
        : {})
    };

    const skip = (page - 1) * limit;

    // Fetch the requested page and total count concurrently
    const [posts, totalItems] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy: sortOptions[sort],
        skip,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              username: true
            }
          },
          _count: {
            select: {
              comments: true
            }
          }
        }
      }),
      prisma.post.count({ where })
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    res.json({
      status: "success",
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      },
      filters: {
        sort,
        search
      },
      posts
    });
  } catch (error) {
    next(error);
  }
}
