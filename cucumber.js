const fs = require('node:fs');
const path = require('node:path');
const { getTestRunId } = require('./tests/Utils/testRun');

const browserName = process.env.BROWSER || 'chromium';
const runDirectory = path.resolve(
  __dirname,
  'reporters',
  'TrainingReportAnalytics',
  'runs',
  getTestRunId(),
  browserName
);
function getReportDirectories(subdirectory) {
  const baseDirectory = subdirectory ? path.join(runDirectory, subdirectory) : runDirectory;
  return {
    html: path.join(baseDirectory, 'cucumber-report'),
    json: path.join(baseDirectory, 'json-report'),
    extent: path.join(baseDirectory, 'extent-report'),
  };
}

function reportPath(directory, fileName) {
  return path.relative(__dirname, path.join(directory, fileName)).replace(/\\/g, '/');
}

const reportDirectories = getReportDirectories();
for (const directory of Object.values(reportDirectories)) {
  fs.mkdirSync(directory, { recursive: true });
}

const common = {
  require: ['BDD/StepDefinitions/**/*.js', 'BDD/Hooks/**/*.js'],
  formatOptions: {
    snippetInterface: 'async-await',
  },
};

const featureFiles = {
  course: ['BDD/features/TrainingReportAnalytics/course_management.feature'],
  reports: ['BDD/features/TrainingReportAnalytics/reports_analytics.feature'],
  reportManagement: ['BDD/features/TrainingReportAnalytics/report_management.feature'],
  session: ['BDD/features/TrainingReportAnalytics/session_scheduling.feature'],
  login: ['BDD/features/TrainingReportAnalytics/login.feature'],
  employeeManagement: [
    'BDD/features/EmployeeManagement/AddEmployee.feature',
    'BDD/features/EmployeeManagement/CreateLoginDetails.feature',
    'BDD/features/EmployeeManagement/JobDetails.feature',
    'BDD/features/EmployeeManagement/Navigation.feature',
    'BDD/features/EmployeeManagement/Onboarding.feature',
    'BDD/features/EmployeeManagement/PersonalDetails.feature',
    'BDD/features/EmployeeManagement/employee/ExcelCellData.feature',
  ],
};

const defaultFeatureFiles = [
  ...featureFiles.course,
  ...featureFiles.session,
  ...featureFiles.reports,
  ...featureFiles.reportManagement,
];

function createProfile({ paths, tags, reportName, reportSubdirectory, intentionalFailureProfile = false }) {
  const profileReportDirectories = reportSubdirectory
    ? getReportDirectories(reportSubdirectory)
    : reportDirectories;
  for (const directory of Object.values(profileReportDirectories)) {
    fs.mkdirSync(directory, { recursive: true });
  }

  const profile = {
    ...common,
    paths,
    format: [
      'progress-bar',
      'summary',
      `html:${reportPath(profileReportDirectories.html, `${reportName}.html`)}`,
      `json:${reportPath(profileReportDirectories.json, `${reportName}.json`)}`,
      `cucumber-js-extent:${reportPath(profileReportDirectories.extent, `${reportName}-extent.html`)}`,
    ],
  };

  profile.tags = intentionalFailureProfile
    ? (tags || '@IntentionalFailure')
    : tags
      ? `(${tags}) and not @IntentionalFailure`
      : 'not @IntentionalFailure';
  return profile;
}

module.exports = {
  default: createProfile({
    paths: defaultFeatureFiles,
    reportName: 'index',
  }),
  course: createProfile({
    paths: featureFiles.course,
    reportName: 'course-management',
  }),
  reports: createProfile({
    paths: featureFiles.reports,
    reportName: 'reports-analytics',
  }),
  'report-management': createProfile({
    paths: featureFiles.reportManagement,
    reportName: 'report-management',
  }),
  session: createProfile({
    paths: featureFiles.session,
    reportName: 'session-scheduling',
  }),
  'session-failures': createProfile({
    paths: featureFiles.session,
    tags: '@IntentionalFailure',
    reportName: 'session-failed-cases',
    reportSubdirectory: 'intentional-failures',
    intentionalFailureProfile: true,
  }),
  login: createProfile({
    paths: featureFiles.login,
    reportName: 'login',
  }),
  'employee-management': createProfile({
    paths: featureFiles.employeeManagement,
    reportName: 'employee-management',
  }),
  functional: createProfile({
    paths: defaultFeatureFiles,
    tags: '@Functional',
    reportName: 'functional',
  }),
  negative: createProfile({
    paths: defaultFeatureFiles,
    tags: '@Negative',
    reportName: 'negative',
  }),
  static: createProfile({
    paths: defaultFeatureFiles,
    tags: '@Static',
    reportName: 'static',
  }),
  datadriven: createProfile({
    paths: defaultFeatureFiles,
    tags: '@DataDriven',
    reportName: 'data-driven',
  }),
  parameterized: createProfile({
    paths: defaultFeatureFiles,
    tags: '@Parameterised or @Parameterized',
    reportName: 'parameterized',
  }),
  boundary: createProfile({
    paths: defaultFeatureFiles,
    tags: '@Boundary',
    reportName: 'boundary',
  }),
  sanity: createProfile({
    paths: defaultFeatureFiles,
    tags: '@Sanity',
    reportName: 'sanity',
  }),
  smoke: createProfile({
    paths: defaultFeatureFiles,
    tags: '@Smoke',
    reportName: 'smoke',
  }),
};
