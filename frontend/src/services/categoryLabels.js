const frenchCategoryLabels = new Map([
  ['electronics', 'Électronique'],
  ['fashion', 'Mode'],
  ['home & living', 'Maison et décoration'],
  ['beauty', 'Beauté'],
  ['food & agriculture', 'Alimentation et agriculture'],
  ['other', 'Autre'],
]);

export function categoryLabel(category, language) {
  if (!category || language !== 'fr') return category;
  return frenchCategoryLabels.get(category.trim().toLocaleLowerCase('en')) || category;
}
