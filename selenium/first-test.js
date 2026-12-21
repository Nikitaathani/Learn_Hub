const { Builder, By, until } = require('selenium-webdriver');

const BASE = 'http://localhost:5174';          // change to your site's address
const EMAIL = 'admin1@kletech.ac.in';         // change to a real student login
const PASSWORD = 'Admin1@123';         // change to its password

(async () => {
  const driver = await new Builder().forBrowser('chrome').build();
  try {
    await driver.manage().window().maximize();
    await driver.get(`${BASE}/login`);
    await driver.findElement(By.name('email')).sendKeys(EMAIL);
    await driver.findElement(By.name('password')).sendKeys(PASSWORD);
    await driver.findElement(By.css("button[type='submit']")).click();
    await driver.wait(async () => !(await driver.getCurrentUrl()).includes('/login'), 8000);
    console.log('PASS: student logged in');
  } catch (e) {
    console.log('FAIL:', e.message);
  } finally {
    await driver.sleep(3000);
    await driver.quit();
  }
})();