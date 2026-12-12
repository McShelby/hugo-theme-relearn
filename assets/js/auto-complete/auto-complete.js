/*
    JavaScript autoComplete v1.0.4+
        McShelby/hugo-theme-relearn#155
            - PR #46, PR #75: introducing selectorToInsert and anchor to it
            - sticky dropdown on scrolling
        McShelby/hugo-theme-relearn#387
            - don't empty search input if no data-val is given
            - don't delete search term but close suggestions when suggestions are open
            - delete search term when suggestions are closed
        McShelby/hugo-theme-relearn#452
            - register focus event ignoring minChars because that doesn't make sense
        McShelby/hugo-theme-relearn#452
            - on ESC, close overlay without deleting search term if overlay is open
            - on ESC, delete search term if overlay is closed
            - on UP, preventDefault to keep cursor in position
        McShelby/hugo-theme-relearn#1258
            - tell assistive technology about the combobox, its list, its options and their state
        McShelby/hugo-theme-relearn#1304
            - name the list by the aria-label of the input, if it has one
            - number the lists, so their ids don't depend on the id of the input
            - insert the list into the closest ancestor of the input matching selectorToInsert
        McShelby/hugo-theme-relearn#1355
            - limit the height of the list to the visible part of the window below it
        McShelby/hugo-theme-relearn#490
            - keep the suggestions under the term they were asked for, and show them only while it is still in the box
            - ask for a term even if one of its beginnings had no suggestions
            - keep the suggestions of a term named like a member of an object, like "constructor"
            - ask for suggestions on input as well, for text coming without a key let go of
            - leave a click with another button or a modifier key to the browser, eg. to open a suggestion in a new tab
            - keep the term in the box if the chosen suggestion brings no value of its own
            - don't show suggestions coming in after the box was left
            - forget the suggestions shown once there are none for the term in the box, so UP and DOWN don't bring them back
            - add onUpdate, telling that the suggestions shown changed
            - skip lines of the list that are no suggestions on UP

    Copyright (c) 2014 Simon Steinberger / Pixabay
    GitHub: https://github.com/Pixabay/JavaScript-autoComplete
    License: http://www.opensource.org/licenses/mit-license.php
*/

var autoComplete = (function(){
    // "use strict";
    var instances = 0;
    function autoComplete(options){
        if (!document.querySelector) return;

        // helpers
        function hasClass(el, className){ return el.classList ? el.classList.contains(className) : new RegExp('\\b'+ className+'\\b').test(el.className); }

        function addEvent(el, type, handler){
            if (el.attachEvent) el.attachEvent('on'+type, handler); else el.addEventListener(type, handler);
        }
        function removeEvent(el, type, handler){
            if (el.detachEvent) el.detachEvent('on'+type, handler); else el.removeEventListener(type, handler);
        }
        function live(elClass, event, cb, context){
            addEvent(context || document, event, function(e){
                var found, el = e.target || e.srcElement;
                while (el && !(found = hasClass(el, elClass))) el = el.parentElement;
                if (found) cb.call(el, e);
            });
        }

        var o = {
            selector: 0,
            source: 0,
            minChars: 3,
            delay: 150,
            offsetLeft: 0,
            offsetTop: 1,
            cache: 1,
            menuClass: '',
            selectorToInsert: 0,
            renderItem: function (item, search){
                // escape special characters
                search = search.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                var re = new RegExp("(" + search.split(' ').join('|') + ")", "gi");
                return '<div class="autocomplete-suggestion" data-val="' + item + '">' + item.replace(re, "<b>$1</b>") + '</div>';
            },
            onSelect: function(e, term, item){},
            onUpdate: function(term){}
        };
        for (var k in options) { if (options.hasOwnProperty(k)) o[k] = options[k]; }

        // init
        var elems = typeof o.selector == 'object' ? [o.selector] : document.querySelectorAll(o.selector);
        for (var i=0; i<elems.length; i++) {
            var that = elems[i];

            // create suggestions container "sc"
            that.sc = document.createElement('div');
            that.sc.className = 'autocomplete-suggestions '+o.menuClass;

            that.autocompleteAttr = that.getAttribute('autocomplete');
            that.setAttribute('autocomplete', 'off');
            // without a prototype, as a term may be named like one of its members
            that.cache = Object.create(null);
            that.last_val = '';

            // the input and its suggestions are a combobox and its list
            that.sc.id = 'autocomplete-' + (++instances) + '-suggestions';
            that.sc.setAttribute('role', 'listbox');
            var label = that.getAttribute('aria-label') || (that.labels && that.labels.length ? that.labels[0].textContent.replace(/^\s+|\s+$/g, '') : '');
            if (label) that.sc.setAttribute('aria-label', label);
            that.setAttribute('role', 'combobox');
            that.setAttribute('aria-autocomplete', 'list');
            that.setAttribute('aria-controls', that.sc.id);
            that.setAttribute('aria-expanded', 'false');
            var hide = function(){
                that.sc.style.display = 'none';
                that.setAttribute('aria-expanded', 'false');
                that.removeAttribute('aria-activedescendant');
            };
            var clear = function(){
                that.sc.innerHTML = '';
                hide();
            };
            var select = function(el){
                el.className += ' selected';
                el.setAttribute('aria-selected', 'true');
                that.setAttribute('aria-activedescendant', el.id);
            };
            var deselect = function(el){
                el.className = el.className.replace('selected', '');
                el.setAttribute('aria-selected', 'false');
                if (that.getAttribute('aria-activedescendant') == el.id) that.removeAttribute('aria-activedescendant');
            };

			var parentElement;
            if (typeof o.selectorToInsert === "string") {
                var insertInto = that.closest(o.selectorToInsert) || document.querySelector(o.selectorToInsert);
                if (insertInto instanceof HTMLElement) parentElement = insertInto;
			}
			that.updateSC = function(resize, next){
                var rect = that.getBoundingClientRect();
				var parentOffsetLeft = 0;
                var parentOffsetTop = 0;
                var pageXOffset = 0;
                var pageYOffset = 0;
                if (parentElement != false) {
                    parentOffsetLeft = parentElement.getBoundingClientRect().left;
                    parentOffsetTop = parentElement.getBoundingClientRect().top;
                } else {
                    pageXOffset = window.pageXOffset || document.documentElement.scrollLeft;
                    pageYOffset = window.pageYOffset || document.documentElement.scrollTop;
                }
                // Is this really the job of the tool or should it be deferred to the user?
                // that.sc.style.left = Math.round(rect.left + pageXOffset + o.offsetLeft - parentOffsetLeft) + 'px';
                // that.sc.style.top = Math.round(rect.bottom + pageYOffset + o.offsetTop - parentOffsetTop) + 'px';
                // that.sc.style.width = Math.round(rect.right - rect.left) + 'px'; // outerWidth
                if (!resize) {
                    that.sc.style.display = 'block';
                    that.setAttribute('aria-expanded', 'true');
                    fit();
                    that.sc.maxHeight = parseInt((window.getComputedStyle ? getComputedStyle(that.sc, null) : that.sc.currentStyle).maxHeight);
                    if (!that.sc.suggestionHeight) that.sc.suggestionHeight = that.sc.querySelector('.autocomplete-suggestion').offsetHeight;
                    if (that.sc.suggestionHeight)
                        if (!next) that.sc.scrollTop = 0;
                        else {
                            var scrTop = that.sc.scrollTop, selTop = next.getBoundingClientRect().top - that.sc.getBoundingClientRect().top;
                            if (selTop + that.sc.suggestionHeight - that.sc.maxHeight > 0)
                                that.sc.scrollTop = selTop + that.sc.suggestionHeight + scrTop - that.sc.maxHeight;
                            else if (selTop < 0)
                                that.sc.scrollTop = selTop + scrTop;
                        }
                }
                else if (that.sc.style.display == 'block') fit();
            }
            // the window may be partly covered, eg. by a virtual keyboard, so
            // only the visible part of it below the list is free for the list
            var fit = function(){
                var viewport = window.visualViewport;
                that.sc.style.setProperty('--autocomplete-visible-height', Math.floor(viewport.offsetTop + viewport.height - that.sc.getBoundingClientRect().top) + 'px');
            };
            addEvent(window, 'resize', that.updateSC);
            addEvent(window.visualViewport, 'resize', that.updateSC);
            addEvent(window.visualViewport, 'scroll', that.updateSC);

            if (parentElement) {
                parentElement.appendChild(that.sc);
            } else {
                document.body.appendChild(that.sc);
            }

            live('autocomplete-suggestion', 'mouseleave', function(e){
                var sel = that.sc.querySelector('.autocomplete-suggestion.selected');
                if (sel) setTimeout(function(){ deselect(sel); }, 20);
            }, that.sc);

            live('autocomplete-suggestion', 'mouseover', function(e){
                var sel = that.sc.querySelector('.autocomplete-suggestion.selected');
                if (sel) deselect(sel);
                select(this);
            }, that.sc);

            live('autocomplete-suggestion', 'mousedown', function(e){
                if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
                if (hasClass(this, 'autocomplete-suggestion')) { // else outside click
                    var v = this.getAttribute('data-val');
                    if (v !== null) that.value = v;
                    o.onSelect(e, v, this);
                    hide();
                }
            }, that.sc);

            that.blurHandler = function(){
                try { var over_sb = document.querySelector('.autocomplete-suggestions:hover'); } catch(e){ var over_sb = 0; }
                if (!over_sb) {
                    that.last_val = that.value;
                    hide();
                    setTimeout(function(){ hide(); }, 350); // hide suggestions on fast input
                } else if (that !== document.activeElement) setTimeout(function(){ that.focus(); }, 20);
            };
            addEvent(that, 'blur', that.blurHandler);

            var suggest = function(data, val){
                // an answer belongs to the term it was asked for, which may no longer be in the box
                if (val === undefined) val = that.value;
                that.cache[val] = data;
                if (val != that.value || that !== document.activeElement) return;
                if (data.length && val.length >= o.minChars) {
                    var s = '';
                    for (var i=0;i<data.length;i++) s += o.renderItem(data[i], val);
                    that.sc.innerHTML = s;
                    var items = that.sc.querySelectorAll('.autocomplete-suggestion');
                    for (var j=0;j<items.length;j++) {
                        items[j].id = that.sc.id + '-' + j;
                        items[j].setAttribute('role', 'option');
                        items[j].setAttribute('aria-selected', 'false');
                    }
                    that.removeAttribute('aria-activedescendant');
                    that.updateSC(0);
                }
                else
                    clear();
                o.onUpdate(val);
            }

            that.keydownHandler = function(e){
                var key = window.event ? e.keyCode : e.which;
                // down (40), up (38)
                if ((key == 40 || key == 38) && that.sc.innerHTML) {
                    e.preventDefault();
                    var next, sel = that.sc.querySelector('.autocomplete-suggestion.selected');
                    if (!sel) {
                        next = (key == 40) ? that.sc.querySelector('.autocomplete-suggestion') : that.sc.childNodes[that.sc.childNodes.length - 1]; // first : last
                        select(next);
                        if (next.getAttribute('data-val')) that.value = next.getAttribute('data-val');
                    } else {
                        next = (key == 40) ? sel.nextSibling : sel.previousSibling;
                        if (next && hasClass(next, 'autocomplete-suggestion')) {
                            deselect(sel);
                            select(next);
                            if (next.getAttribute('data-val')) that.value = next.getAttribute('data-val');
                        }
                        else {
                            deselect(sel);
                            that.value = that.last_val;
                            next = 0;
                        }
                    }
                    that.updateSC(0, next);
                    return false;
                }
                // esc
                else if (key == 27) {
                    if (that.sc.style.display != 'none') {
                        // just close the overlay if it's open, and prevent other listeners
                        // from recognizing it; this is not for you!
                        e.preventDefault();
                        e.stopImmediatePropagation();
                        hide();
                        var sel = that.sc.querySelector('.autocomplete-suggestion.selected');
                        if (sel) {
                            that.focus();
                        }
                    }
                    else {
                        // if no overlay is open, we want to remove the search term and also
                        // want other listeners to recognize it
                        that.value = '';
                        clear();
                        o.onUpdate('');
                    }
                }
                // enter
                else if (key == 13 || key == 9) {
                    var sel = that.sc.querySelector('.autocomplete-suggestion.selected');
                    if (sel && that.sc.style.display != 'none') { o.onSelect(e, sel.getAttribute('data-val'), sel); setTimeout(function(){ hide(); }, 20); }
                }
            };
            addEvent(that, 'keydown', that.keydownHandler);

            that.keyupHandler = function(e){
                var key = window.event ? e.keyCode : e.which;
                if (!key || (key < 35 || key > 40) && key != 13 && key != 27) {
                    var val = that.value;
                    if (val.length >= o.minChars) {
                        if (val != that.last_val) {
                            that.last_val = val;
                            clearTimeout(that.timer);
                            // a longer term may find what one of its beginnings didn't, by a similar spelling
                            if (o.cache && val in that.cache) { suggest(that.cache[val]); return; }
                            that.timer = setTimeout(function(){ o.source(val, function(data){ suggest(data, val); }) }, o.delay);
                        }
                    } else {
                        that.last_val = val;
                        clear();
                        o.onUpdate(val);
                    }
                }
            };
            addEvent(that, 'keyup', that.keyupHandler);
            // text can come without a key let go of: committed by an input method, pasted by mouse or dictated;
            // only what the reader does, not a value a script sets, like the term of the last search on page load;
            // a box emptied by a script has no suggestions anymore, though
            that.inputHandler = function(e){ if (e.isTrusted || !that.value) that.keyupHandler(e); };
            addEvent(that, 'input', that.inputHandler);

            that.focusHandler = function(e){
                that.last_val = '\n';
                that.keyupHandler(e)
            };
            addEvent(that, 'focus', that.focusHandler);
        }

        // public destroy method
        this.destroy = function(){
            for (var i=0; i<elems.length; i++) {
                var that = elems[i];
                removeEvent(window, 'resize', that.updateSC);
                removeEvent(window.visualViewport, 'resize', that.updateSC);
                removeEvent(window.visualViewport, 'scroll', that.updateSC);
                removeEvent(that, 'blur', that.blurHandler);
                removeEvent(that, 'focus', that.focusHandler);
                removeEvent(that, 'keydown', that.keydownHandler);
                removeEvent(that, 'keyup', that.keyupHandler);
                removeEvent(that, 'input', that.inputHandler);
                if (that.autocompleteAttr)
                    that.setAttribute('autocomplete', that.autocompleteAttr);
                else
                    that.removeAttribute('autocomplete');
                try {
                    that.sc.parentNode.removeChild(that.sc);
                } catch (error) {
                    console.log('Destroying error: can\'t find target selector', error);
                    throw error;
                }
                that = null;
            }
        };
    }
    return autoComplete;
})();

(function(){
    if (typeof define === 'function' && define.amd)
        define('autoComplete', function () { return autoComplete; });
    else if (typeof module !== 'undefined' && module.exports)
        module.exports = autoComplete;
    else
        window.autoComplete = autoComplete;
})();
