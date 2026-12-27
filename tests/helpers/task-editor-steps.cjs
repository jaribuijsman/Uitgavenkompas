'use strict';

module.exports = async function addTaskEditorSteps(page, steps) {
 const checklist = page.locator('#lifeTaskForm .mx-task-checklist');
 if (!await checklist.evaluate(el => el.open)) await checklist.locator('summary').first().click();
 const inputs = checklist.locator('[data-task-step-text]');
 for (const text of steps) {
  await checklist.locator('[data-task-step-add]').click();
  await inputs.last().fill(text);
 }
};
