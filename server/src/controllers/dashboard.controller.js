import * as dashboardService from '../services/dashboard.service.js';

export async function summary(req, res) {
  const data = await dashboardService.getDashboardSummary(req.user._id);
  return res.status(200).json({
    success: true,
    data,
  });
}
