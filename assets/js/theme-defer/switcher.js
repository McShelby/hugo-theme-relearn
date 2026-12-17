// the selects of the menu for language, variant and version

export function handleLanguageSwitcher() {
  document.querySelectorAll('.R-languageswitcher select').forEach(function (select) {
    select.addEventListener('change', function (event) {
      const url = this.selectedOptions[0].dataset.url;
      this.value = this.querySelector('[data-selected]')?.value ?? select.value;
      window.location = url;
    });
  });
}

export function handleVariantSwitcher() {
  document.querySelectorAll('.R-variantswitcher select').forEach(function (select) {
    select.addEventListener('change', function (event) {
      var variant = this.value;
      window.relearn.fadeVariant(function () {
        window.relearn.changeVariant(variant);
      });
    });
  });
}

export function handleVersionSwitcher() {
  document.querySelectorAll('.R-versionswitcher select').forEach(function (select) {
    select.addEventListener('change', function (event) {
      const option = this.selectedOptions[0];
      const url = option.dataset.url;
      this.value = this.querySelector('[data-selected]')?.value ?? select.value;
      window.location = url;
    });
  });
}

export function handleMenuSelectKeys() {
  // a select drawn by us opens its list on the up/down keys, while the one the
  // browser draws selects the neighbouring option right away; we do the latter
  // for both, so all browsers behave alike
  document.querySelectorAll('.menu-control select').forEach(function (select) {
    select.addEventListener('keydown', function (event) {
      if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || (event.key != 'ArrowUp' && event.key != 'ArrowDown')) {
        return;
      }
      if (select.matches(':open')) {
        // inside of the open list the keys move between its options
        return;
      }
      event.preventDefault();
      var options = Array.from(select.options).filter(function (option) {
        return !option.disabled;
      });
      var index = options.indexOf(select.selectedOptions[0]) + (event.key == 'ArrowUp' ? -1 : 1);
      if (index < 0 || index >= options.length) {
        return;
      }
      select.value = options[index].value;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
}
