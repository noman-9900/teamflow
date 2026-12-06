
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const logger = require("./config/logger");

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const workspaceRoutes = require("./routes/workspace.routes");
const projectRoutes = require("./routes/project.routes");
const membershipRoutes = require("./routes/membership.routes");
const invitationRoutes = require("./routes/invitation.routes");
const invitationAcceptRoutes = require("./routes/invitation.accept.routes");
const projectPermissionRoutes = require("./routes/projectPermission.routes");
const taskRoutes = require("./routes/task.routes");
const notificationRoutes = require("./routes/notification.routes");
const commentRoutes = require("./routes/comment.routes");
const activityRoutes = require("./routes/activity.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const notificationPreferenceRoutes = require("./routes/notificationPreference.routes");
const attachmentRoutes = require("./routes/attachment.routes");
const errorHandler = require("./middleware/error.middleware");

const app = express();

// Allowed frontend origins
const allowedOrigins = new Set([
  "https://teamflow-pfpk.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

// CORS configuration
const corsOptions = {
  origin(origin, callback) {
    const isAllowed =
      !origin ||
      allowedOrigins.has(origin) ||
      (typeof origin === "string" &&
        /^https:\/\/teamflow-pfpk(?:-[a-z0-9-]+)?-noman-2498\.vercel\.app$/.test(origin));

    if (isAllowed) {
      return callback(null, true);
    }

    logger.warn("Blocked CORS origin", { origin });
    return callback(new Error("Origin is not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

// Global middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(
  morgan(process.env.NODE_ENV === "production" ? "combined" : "dev", {
    stream: {
      write: (message) => logger.http(message.trim()),
    },
  })
);

// Root route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to TeamFlow API",
  });
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "TeamFlow API is running",
  });
});

// API routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/notification-preferences", notificationPreferenceRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/invitations", invitationAcceptRoutes);

app.use("/api/v1/workspaces", workspaceRoutes);
app.use("/api/v1/workspaces/:workspaceId/members", membershipRoutes);
app.use("/api/v1/workspaces/:workspaceId/invitations", invitationRoutes);

app.use("/api/v1/workspaces/:workspaceId/projects", projectRoutes);

app.use(
  "/api/v1/workspaces/:workspaceId/projects/:projectId/permissions",
  projectPermissionRoutes
);

app.use(
  "/api/v1/workspaces/:workspaceId/projects/:projectId/tasks",
  taskRoutes
);

app.use("/api/v1/workspaces/:workspaceId/activity", activityRoutes);
app.use("/api/v1/tasks/:taskId/comments", commentRoutes);
app.use("/api/v1/tasks/:taskId/attachments", attachmentRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: "Route not found",
    },
  });
});

// Global error handler
app.use(errorHandler);

module.exports = app;
