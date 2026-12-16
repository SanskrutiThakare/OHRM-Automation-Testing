Feature: OrangeHRM login

  @TC_Login_01 @Smoke
  Scenario: Login with valid credentials
    Given I am logged in with the configured OrangeHRM account
    Then I should see the Dashboard page
