const projectService = require("../services/project.service");

const ApiError = require("../utils/ApiError");

const {
  projectQuerySchema,
} = require("../validations/project.validation");

const getProjectProgress = async (req, res) => {
  const projects = await projectService.getProjectProgress(req.params.workspaceId, req.user.id);
  res.status(200).json({ success: true, data: { projects } });
};

const createProject = async (req, res) => {
  const project = await projectService.createProject(
    req.params.workspaceId,
    req.user.id,
    req.body
  );

  res.status(201).json({
    success: true,
    message: "Project created successfully",
    data: { project },
  });
};

const getProjects = async (req, res) => {
  const result = projectQuerySchema.safeParse(req.query);

  if (!result.success) {
    throw new ApiError(
      400,
      result.error.issues.map((issue) => issue.message).join(", ")
    );
  }

  const data = await projectService.getProjects(
    req.params.workspaceId,
    req.user.id,
    result.data
  );

  res.status(200).json({
    success: true,
    data,
  });
};

const getProjectById = async (req, res) => {
  const project = await projectService.getProjectById(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id
  );

  res.status(200).json({
    success: true,
    data: { project },
  });
};

const updateProject = async (req, res) => {
  const project = await projectService.updateProject(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.body
  );

  res.status(200).json({
    success: true,
    message: "Project updated successfully",
    data: { project },
  });
};

const assignManager = async (req, res) => {
  const assignment = await projectService.assignManager(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.body.userId
  );

  res.status(200).json({
    success: true,
    message: "Project manager assigned successfully",
    data: { assignment },
  });
};

const listManagers = async (req, res) => {
  const managers = await projectService.listManagers(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id
  );
  res.status(200).json({ success: true, data: { managers } });
};

const completeProject = async (req, res) => {
  const project = await projectService.completeProject(req.params.workspaceId, req.params.projectId, req.user.id);
  res.json({ success: true, message: "Project completed successfully", data: { project } });
};
const archiveProject = async (req, res) => {
  const project = await projectService.archiveProject(req.params.workspaceId, req.params.projectId, req.user.id);
  res.json({ success: true, message: "Project archived successfully", data: { project } });
};
const deleteProject = async (req, res) => {
  const project = await projectService.deleteProject(req.params.workspaceId, req.params.projectId, req.user.id);
  res.json({ success: true, message: "Project archived successfully", data: { project } });
};
const restoreProject = async (req, res) => {
  const project = await projectService.restoreProject(req.params.workspaceId, req.params.projectId, req.user.id);
  res.json({ success: true, message: "Project restored successfully", data: { project } });
};
const removeManager = async (req, res) => {
  await projectService.removeManager(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.params.userId
  );

  res.status(200).json({
    success: true,
    message: "Project manager removed successfully",
  });
};

module.exports = {
  getProjectProgress,
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  assignManager,
  listManagers,
  removeManager,
  completeProject,
  archiveProject,
  deleteProject,
  restoreProject,
};