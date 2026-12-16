const OnboardingListPage = require('./OnboardingListPage');
const OnboardingStageProgressPage = require('./OnboardingStageProgressPage');
const SurveyCampaignsPage = require('./SurveyCampaignsPage');
const SurveyReportsPage = require('./SurveyReportsPage');
const SurveyTemplatesPage = require('./SurveyTemplatesPage');

/**
 * Shared Cucumber World accessors for Onboarding and Surveys step definitions.
 */
function onboardingListPage(world) {
  world.onboardingListPage ||= new OnboardingListPage(world.page);
  return world.onboardingListPage;
}

function onboardingStageProgressPage(world) {
  world.onboardingStageProgressPage ||= new OnboardingStageProgressPage(world.page);
  return world.onboardingStageProgressPage;
}

function surveyCampaignsPage(world) {
  world.surveyCampaignsPage ||= new SurveyCampaignsPage(world.page);
  return world.surveyCampaignsPage;
}

function surveyReportsPage(world) {
  world.surveyReportsPage ||= new SurveyReportsPage(world.page);
  return world.surveyReportsPage;
}

function surveyTemplatesPage(world) {
  world.surveyTemplatesPage ||= new SurveyTemplatesPage(world.page);
  return world.surveyTemplatesPage;
}

module.exports = {
  onboardingListPage,
  onboardingStageProgressPage,
  surveyCampaignsPage,
  surveyReportsPage,
  surveyTemplatesPage,
};
