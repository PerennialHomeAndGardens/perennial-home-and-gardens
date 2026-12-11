(() => {
  'use strict';

  const pet = document.getElementById('hp-guide-pet');
  if (pet) {
    const choices = [...window.PHGHouseplants].sort((a, b) => a.name.localeCompare(b.name));
    for (const plant of choices) pet.add(new Option(plant.name, plant.id));
    pet.addEventListener('change', () => {
      const plant = choices.find(item => item.id === pet.value);
      const result = document.getElementById('hp-pet-result');
      if (!plant) {
        result.textContent = '';
        return;
      }
      const guidance = plant.pets
        ? 'Listed by ASPCA as non-toxic to cats and dogs. Check that the tag shows the same botanical name.'
        : 'Outside Perennial’s verified non-toxic group. Keep it out of reach and verify the botanical name before choosing it.';
      result.textContent = plant.name + ' (' + plant.species + '). ' + guidance;
    });
    document.getElementById('hp-pet-tool').hidden = false;
  }

  const rule = document.getElementById('hp-water-rule');
  if (rule) {
    const feel = document.getElementById('hp-water-feel');
    const result = document.getElementById('hp-water-result');
    const update = () => {
      if (!rule.value || !feel.value) {
        result.textContent = '';
      } else if (feel.value === 'wet' || (rule.value === 'through' && feel.value === 'top')) {
        result.textContent = 'Wait and check the mix again before watering.';
      } else if (rule.value === 'unknown') {
        result.textContent = 'Check the plant’s care guide for how much it should dry between waterings.';
      } else {
        result.textContent = 'The mix feels ready based on the care guidance you selected. Water it and let the pot drain.';
      }
    };
    rule.addEventListener('change', update);
    feel.addEventListener('change', update);
    document.getElementById('hp-water-tool').hidden = false;
  }
})();
