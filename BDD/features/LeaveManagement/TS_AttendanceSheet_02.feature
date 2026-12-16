Feature: Attendance Sheets data format and optional columns

  Background:
    Given the user is logged in and is on the Attendance Sheets page

  @TS_AttendanceSheet_02 @TC_AttendanceSheet_07
  Scenario: Verify the default time format displays hours and minutes
    Then the time format should be HHh MMm for all time columns

  @TS_AttendanceSheet_02 @TC_AttendanceSheet_08
  Scenario: Verify decimal time format updates time values
    When the user selects the decimal time format
    Then Regular Time, Over Time, and Total Time should display decimal values

  @TS_AttendanceSheet_02 @TC_AttendanceSheet_09
  Scenario: Verify enabling Display Leave Types adds breakdown columns
    When the user enables Display Leave Types
    Then leave type breakdown columns should be displayed

  @TS_AttendanceSheet_02 @TC_AttendanceSheet_11
  Scenario: Verify disabling optional columns removes leave breakdown columns
    When the user disables both optional columns
    Then the report should return to its base columns without layout break

  @TS_AttendanceSheet_02 @TC_AttendanceSheet_12 @DataDrivenExcel
  Scenario: Verify optional columns and horizontal scrolling with Excel data
    When the user enables optional columns using Excel data from workbook "TC_AttendanceSheet_12.xlsx" and sheets "OptionalColumns"
    Then the attendance sheet should display report rows and scroll horizontally

  @TS_AttendanceSheet_02 @TC_AttendanceSheet_12 @DataDrivenJson
  Scenario: Verify optional columns and horizontal scrolling with JSON data
    When the user enables optional columns using JSON data
    Then the attendance sheet should display report rows and scroll horizontally

  @TS_AttendanceSheet_02 @TC_AttendanceSheet_12 @DataDrivenCsv
  Scenario: Verify optional columns and horizontal scrolling with CSV data
    When the user enables optional columns using CSV data
    Then the attendance sheet should display report rows and scroll horizontally

  @TS_AttendanceSheet_02 @TC_AttendanceSheet_12 @DataDrivenFeatureTable
  Scenario: Verify optional columns and horizontal scrolling with a feature data table
    When the user enables all optional columns using this feature data table:
      | label                              |
      | Display Leave Types               |
      | Display Total Adjusted Break Time |
    Then the attendance sheet should display report rows and scroll horizontally
