class DashboardPage {
  #heading;

  constructor(page) {
    this.page = page;
    this.#heading = page.getByRole('link', { name: 'Employee Management' }).first();
  }

  async assertDashboardVisible() {
    await this.#heading.waitFor({ state: 'visible' });
  }
}

module.exports = DashboardPage;
