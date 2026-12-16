@Onboarding
Feature: Onboarding Preboarding List

  Background:
    Given I am logged in to OrangeHRM for Onboarding
    And I open the Onboarding page

  @TC_functionalTesting_Onboarding_01 @Positive @DataTable @DataDriven @Smoke
  Scenario Outline: Search by hire name
    When I click the search box
    And I type "<Name>"
    And I click the Onboarding search icon
    Then I see records matching "<Name>" with the updated count
    When I clear the Onboarding search box
    Then I see the full list again

    Examples:
      | Name                |
      | Rohan Pawar         |
      | Apurva Birajdar     |
      | Leila Yasmin Hassan |

  @TC_functionalTesting_Onboarding_02 @Positive @DataTable @DataDriven
  Scenario Outline: Search by partial name
    When I click the search box
    And I type "<Text>"
    And I click the Onboarding search icon
    Then I see records matching "<Text>" with the updated count
    When I clear the Onboarding search box
    Then I see the full list again

    Examples:
      | Text   |
      | Leila  |
      | Oliver |

  @TC_functionalTesting_Onboarding_03 @Positive @DataTable @DataDriven
  Scenario Outline: Check new hire details
    When I search Onboarding for "<Name>"
    Then I see email "<Email>", phone "<ContactNumber>", and joined date "<JoinedDate>"
    When I clear the Onboarding search box
    Then I see the full list again

    Examples:
      | Name                 | Email                     | ContactNumber  | JoinedDate       |
      | Leila Yasmin Hassan  | leila.hassan@hushmail.com | 20-555-6778    | Tue, 29 Apr 2025 |
      | Oliver James Smith   | oliver.smith@me.com       | 44 7700 987654 | Tue, 29 Apr 2025 |
      | Jacob James Robinson | jacob.robinson@msn.com    | 1 312 555 6789 | Tue, 29 Apr 2025 |

  @TC_functionalTesting_Onboarding_04 @Positive @Parameterized
  Scenario Outline: Search with parameter text
    When I type "<SearchText>" in the search box
    And I click the Onboarding search icon
    Then I see records matching "<SearchText>"
    When I clear the Onboarding search box
    Then I see the full list again

    Examples:
      | SearchText |
      | Rohan      |
      | Arjun      |
      | Priya      |

  @TC_functionalTesting_Onboarding_05 @Negative
  Scenario Outline: Search for a missing name
    When I click the search box
    And I type a missing name "<MissingName>"
    And I click the Onboarding search icon
    Then I see an Onboarding no-results message
    But I don't see "<MissingName>" in the list

    Examples:
      | MissingName |
      | sarthak     |
      | NoMatchXYZ  |
