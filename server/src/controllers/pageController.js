const config = require('../config/env');
const pageService = require('../services/pageService');
const { getAllowedExtensions, getAcceptedFileTypeGroups } = require('../middleware/upload');

/**
 * Public configuration / institution context used by the React client.
 */
function getConfig(req, res) {
  res.json({
    data: {
      siteUrl: config.siteUrl,
      institutionName: config.institutionName,
      departmentName: config.departmentName,
      departmentShort: config.departmentShort,
      institutionCity: config.institutionCity,
      contactEmail: config.contactEmail,
      allowedEmailDomain: config.allowedEmailDomain,
      hasAdminCode: Boolean(config.adminRegistrationCode && config.adminRegistrationCode.length > 0),
      maxFileSizeMb: config.maxFileSizeMb || 500,
      allowedExtensions: getAllowedExtensions(),
      acceptedFileTypeGroups: getAcceptedFileTypeGroups()
    }
  });
}

async function getHome(req, res, next) {
  try {
    const data = await pageService.getHomeData();
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getConfig, getHome };
