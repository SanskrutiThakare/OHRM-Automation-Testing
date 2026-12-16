const AssignLeavePage = require('./AssignLeavePage');
const AttendanceSheetsPage = require('./AttendanceSheetsPage');
const BulkAssignLeavePage = require('./BulkAssignLeavePage');

/**
 * Shared Cucumber World accessors for Leave Management step definitions.
 */
function assignLeavePage(world) {
  world.assignLeavePage ||= new AssignLeavePage(world.page);
  return world.assignLeavePage;
}

function attendanceSheetsPage(world) {
  world.attendanceSheetsPage ||= new AttendanceSheetsPage(world.page);
  return world.attendanceSheetsPage;
}

function bulkAssignLeavePage(world) {
  world.bulkAssignLeavePage ||= new BulkAssignLeavePage(world.page);
  return world.bulkAssignLeavePage;
}

module.exports = {
  assignLeavePage,
  attendanceSheetsPage,
  bulkAssignLeavePage,
};
