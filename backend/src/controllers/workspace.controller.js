const workspaceService = require("../services/workspace.service");

const createWorkspace = async (req, res) => {
  const workspace = await workspaceService.createWorkspace(
    req.user.id,
    req.body
  );

  res.status(201).json({
    success: true,
    message: "Workspace created successfully",
    data: {
      workspace,
    },
  });
};

const getWorkspaces = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";
  const workspaces = await workspaceService.getWorkspaces(req.user.id, search);

  res.status(200).json({
    success: true,
    data: {
      workspaces,
    },
  });
};

const getWorkspaceById = async (req, res) => {
  const workspace = await workspaceService.getWorkspaceById(
    req.params.workspaceId,
    req.user.id
  );

  res.status(200).json({
    success: true,
    data: {
      workspace,
    },
  });
};

const updateWorkspace = async (req, res) => {
  const workspace = await workspaceService.updateWorkspace(
    req.params.workspaceId,
    req.user.id,
    req.body
  );

  res.status(200).json({
    success: true,
    message: "Workspace updated successfully",
    data: {
      workspace,
    },
  });
};

const deleteWorkspace = async (req, res) => {
  await workspaceService.deleteWorkspace(
    req.params.workspaceId,
    req.user.id
  );

  res.status(200).json({
    success: true,
    message: "Workspace deleted successfully",
  });
};

module.exports = {
  createWorkspace,
  getWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
};