const CandidatesPage = require('./CandidatesPage');
const VacanciesPage = require('./VacanciesPage');

/**
 * Shared Cucumber World accessors for Recruitment step definitions.
 */
function candidatesPage(world) {
  world.candidatesPage ||= new CandidatesPage(world.page);
  return world.candidatesPage;
}

function vacanciesPage(world) {
  world.vacanciesPage ||= new VacanciesPage(world.page);
  return world.vacanciesPage;
}

module.exports = { candidatesPage, vacanciesPage };
