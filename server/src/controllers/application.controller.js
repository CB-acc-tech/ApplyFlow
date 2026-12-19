import { getTodayDateString } from '@applyflow/shared/utils/date.js';
import * as applicationService from '../services/application.service.js';
import { buildApplicationsCsv } from '../utils/csvExport.js';

export async function create(req, res) {
  const application = await applicationService.createApplication(req.user._id, req.body);
  return res.status(201).json({
    success: true,
    message: 'Application created successfully.',
    data: application,
  });
}

export async function list(req, res) {
  const result = await applicationService.listApplications(req.user._id, req.query);
  return res.status(200).json({
    success: true,
    data: result.data,
    pagination: result.pagination,
  });
}

export async function getById(req, res) {
  const application = await applicationService.getApplicationById(req.user._id, req.params.id);
  return res.status(200).json({
    success: true,
    data: application,
  });
}

export async function update(req, res) {
  const application = await applicationService.updateApplication(
    req.user._id,
    req.params.id,
    req.body
  );
  return res.status(200).json({
    success: true,
    message: 'Application updated successfully.',
    data: application,
  });
}

export async function updateStatus(req, res) {
  const application = await applicationService.updateApplicationStatus(
    req.user._id,
    req.params.id,
    req.body.status
  );
  return res.status(200).json({
    success: true,
    message: 'Application status updated.',
    data: application,
  });
}

export async function remove(req, res) {
  const result = await applicationService.deleteApplication(req.user._id, req.params.id);
  return res.status(200).json({
    success: true,
    message: 'Application deleted successfully.',
    data: result,
  });
}

export async function board(req, res) {
  const result = await applicationService.getBoardApplications(req.user._id, req.query);
  return res.status(200).json({
    success: true,
    data: result,
  });
}

export async function followUps(req, res) {
  const result = await applicationService.getFollowUps(req.user._id);
  return res.status(200).json({
    success: true,
    data: result,
  });
}

export async function exportCsv(req, res) {
  const applications = await applicationService.getApplicationsForExport(req.user._id, req.query);
  const csv = buildApplicationsCsv(applications);
  const filename = `applyflow-applications-${getTodayDateString()}.csv`;

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
}
