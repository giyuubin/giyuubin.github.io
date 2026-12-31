/* Content rendering.
 *
 * Every page is an empty shell; all content comes from /assets/data/*.json.
 * The important rule: if a collection is empty, its nav link is removed on every
 * page, and its section on the home page goes with it. Adding one entry to the
 * JSON brings both back, in the right place, with no HTML edit.
 *
 * Note: fetch() does not work over file://. Preview with a local server,
 * e.g. `python -m http.server`. */
(function () {
  'use strict';

  var DATA = '/assets/data/';
  var ME = 'Kyubin Park';

  var ICONS = {
    envelope:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3 6.5 9 6.5 9-6.5"/></svg>',
    github:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.79 23.4c.6.11.82-.26.82-.58v-2.2c-3.34.73-4.04-1.6-4.04-1.6-.55-1.4-1.34-1.77-1.34-1.77-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.3.76-1.6-2.67-.3-5.47-1.34-5.47-5.96 0-1.32.47-2.39 1.24-3.23-.13-.3-.54-1.53.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.65.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.23 0 4.63-2.8 5.65-5.48 5.95.43.37.81 1.1.81 2.22v3.29c0 .32.21.7.82.58A12 12 0 0 0 12 .5z"/></svg>',
    'google-scholar':
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5.242 13.769 0 9.5 12 0l12 9.5-5.242 4.269C17.548 11.249 14.978 9.5 12 9.5c-2.977 0-5.548 1.748-6.758 4.269zM12 10a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/></svg>'
  };

  var PUB_TYPE_LABEL = {
    'article-journal': 'Journal Articles',
    'paper-conference': 'Conference Papers',
    manuscript: 'Preprints',
    report: 'Technical Reports',
    thesis: 'Theses',
    book: 'Books',
    chapter: 'Book Chapters'
  };

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ---------------------------------------------------------------- utils */

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Content is authored by the site owner, but escaping first and then
  // re-enabling a fixed set of inline tags keeps a stray "<" in a paper title
  // from breaking the page.
  function richText(value) {
    return escapeHtml(value).replace(
      /&lt;(\/?)(em|strong|code)&gt;/g,
      '<$1$2>'
    );
  }

  function attr(value) {
    return escapeHtml(value);
  }

  // no-cache still uses the cached copy, but asks the server first whether it
  // changed. Without it an edit to the JSON can stay invisible through an
  // ordinary reload. Resolves to null on failure, which is not the same as [].
  function fetchJSON(name) {
    return fetch(DATA + name, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error(name + ': HTTP ' + res.status);
        return res.json();
      })
      .catch(function (err) {
        console.error('Failed to load ' + name, err);
        return null;
      });
  }

  // "2026-03-01" -> "Mar 2026". Empty string is a legitimate value: the item
  // renders without a date.
  function formatDate(iso) {
    if (!iso) return '';
    var m = /^(\d{4})-(\d{2})/.exec(iso);
    if (!m) return iso;
    return MONTHS[parseInt(m[2], 10) - 1] + ' ' + m[1];
  }

  // Newest first. Undated entries go last rather than first: we do not know
  // when they happened, and putting them on top would assert they are the most
  // recent thing that has happened.
  function byDateDesc(a, b) {
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    return b.date.localeCompare(a.date);
  }

  function el(id) {
    return document.getElementById(id);
  }

  /* Remove a collection's nav link. The nav uses paths ("/publications/") on
     every page; the anchor form is matched too, so a same-page link added later
     cannot outlive its collection. */
  function dropNavLink(id) {
    var links = document.querySelectorAll(
      '.nav-links a[href="#' + id + '"], .nav-links a[href="/' + id + '/"]'
    );
    Array.prototype.forEach.call(links, function (link) {
      if (link.parentNode) link.parentNode.removeChild(link);
    });
  }

  /* Remove a home page section. Its nav link is a separate decision: a
     collection with entries but nothing featured still has its own page. */
  function dropSection(id) {
    var section = el(id);
    if (section && section.parentNode) section.parentNode.removeChild(section);
  }

  /* ---------------------------------------------------------------- pieces */

  function renderHero(profile) {
    var host = el('hero');
    if (!host || !profile) return;

    var orgs = (profile.organizations || [])
      .map(function (o) {
        return (
          '<li>' +
          (o.url
            ? '<a href="' + attr(o.url) + '">' + escapeHtml(o.name) + '</a>'
            : escapeHtml(o.name)) +
          '</li>'
        );
      })
      .join('');

    var social = (profile.social || [])
      .filter(function (s) {
        return s.link && ICONS[s.icon];
      })
      .map(function (s) {
        var external = s.link.indexOf('http') === 0;
        return (
          '<a href="' + attr(s.link) + '" aria-label="' + attr(s.label) + '"' +
          (external ? ' target="_blank" rel="noopener"' : '') + '>' +
          ICONS[s.icon] +
          '</a>'
        );
      })
      .join('');

    var initials = escapeHtml(profile.initials || '');

    host.innerHTML =
      '<div class="hero-avatar">' +
      '<div class="hero-avatar-initials">' + initials + '</div>' +
      '</div>' +
      '<div class="hero-body">' +
      '<h1 class="hero-name">' + escapeHtml(profile.name) + '</h1>' +
      '<p class="hero-role">' + escapeHtml(profile.role) + '</p>' +
      (orgs ? '<ul class="hero-orgs">' + orgs + '</ul>' : '') +
      (social ? '<div class="hero-social">' + social + '</div>' : '') +
      '</div>';

    // The photo is optional, so the initials render first and are only
    // replaced once an image has actually decoded. Doing it this way round —
    // rather than rendering <img> and listening for 'error' — means there is
    // no broken-image state to flash, and no race where the request fails
    // before the error listener is attached.
    if (!profile.avatar) return;
    var slot = host.querySelector('.hero-avatar');
    var probe = new Image();
    probe.onload = function () {
      probe.alt = profile.name || '';
      probe.width = 240;
      probe.height = 240;
      slot.innerHTML = '';
      slot.appendChild(probe);
    };
    probe.src = profile.avatar;
  }

  function renderAbout(profile) {
    if (!profile) return;

    var bio = el('about-bio');
    if (bio) {
      var paragraphs = Array.isArray(profile.bio)
        ? profile.bio
        : [profile.bio];
      bio.innerHTML = paragraphs
        .filter(Boolean)
        .map(function (p) {
          return '<p>' + richText(p) + '</p>';
        })
        .join('');
    }

    var interests = el('interests');
    if (interests) {
      interests.innerHTML = (profile.interests || [])
        .map(function (i) {
          return '<li>' + escapeHtml(i) + '</li>';
        })
        .join('');
    }

    var education = el('education');
    if (education) {
      education.innerHTML = (profile.education || [])
        .map(function (e) {
          return (
            '<div class="education-item">' +
            '<div class="education-course">' + escapeHtml(e.course) + '</div>' +
            '<div class="education-meta">' + escapeHtml(e.institution) +
            (e.year ? ', ' + escapeHtml(e.year) : '') +
            '</div></div>'
          );
        })
        .join('');
    }
  }

  function hostName(url) {
    var m = /^https?:\/\/(?:www\.)?([^\/]+)/.exec(url || '');
    return m ? m[1] : '';
  }

  /* full: the /news/ layout. The year is already the group heading there, so
     the date is the month alone, and the link's host goes in the margin. */
  function newsItemHTML(item, full) {
    var text = richText(item.title);
    if (item.url) {
      var external = item.url.indexOf('http') === 0;
      text =
        '<a href="' + attr(item.url) + '"' +
        (external ? ' target="_blank" rel="noopener"' : '') + '>' +
        text + '</a>';
    }
    var date = formatDate(item.date);
    if (full) date = date.replace(/ \d{4}$/, '');
    var source = full ? hostName(item.url) : '';
    return (
      '<li class="news-item">' +
      '<div class="news-date">' + escapeHtml(date) + '</div>' +
      '<div class="news-text">' + text + '</div>' +
      (source
        ? '<div class="news-source">' + escapeHtml(source) + '</div>'
        : '') +
      '</li>'
    );
  }

  /* Items arrive sorted, so groups come out newest year first. */
  function groupByYear(items, undatedLabel, listClass, itemHTML) {
    var order = [];
    var groups = {};
    items.forEach(function (item) {
      var year = (item.date || '').slice(0, 4) || undatedLabel;
      if (!groups[year]) {
        groups[year] = [];
        order.push(year);
      }
      groups[year].push(item);
    });

    return order
      .map(function (year) {
        return (
          '<section class="year-group">' +
          '<h2 class="year-title">' + escapeHtml(year) + '</h2>' +
          '<ul class="' + listClass + '">' +
          groups[year]
            .map(function (item) {
              return itemHTML(item, true);
            })
            .join('') +
          '</ul></section>'
        );
      })
      .join('');
  }

  /* limit: that many newest items, flat (home). 0: everything, by year. */
  function renderNews(news, host, limit) {
    if (!host) return;
    var items = news.slice().sort(byDateDesc);

    var undated = items.filter(function (n) {
      return !n.date;
    }).length;
    if (undated) {
      console.warn(
        undated + ' news item(s) have no date. Fill in "date" in ' +
        'assets/data/news.json to place them on the timeline.'
      );
    }

    host.innerHTML = limit
      ? items
          .slice(0, limit)
          .map(function (item) {
            return newsItemHTML(item, false);
          })
          .join('')
      : groupByYear(items, 'Undated', 'news-list', newsItemHTML);
  }

  /* full: include the abstract. */
  function publicationHTML(pub, full) {
    var authors = (pub.authors || [])
      .map(function (a) {
        return a === ME
          ? '<span class="is-me">' + escapeHtml(a) + '</span>'
          : escapeHtml(a);
      })
      .join(', ');

    var venue = pub.publication || pub.publication_short || '';
    var year = (pub.date || '').slice(0, 4);

    // Only when the full name is shown too; otherwise it would say it twice.
    var tag = pub.publication ? pub.publication_short : '';

    var links = [];
    var detail = !full && pub.slug ? '/publications/#' + pub.slug : '';
    if (detail && pub.abstract) links.push(['Abstract', detail]);
    if (pub.url_pdf) links.push(['PDF', pub.url_pdf]);
    if (pub.doi) links.push(['DOI', 'https://doi.org/' + pub.doi]);
    if (pub.url_code) links.push(['Code', pub.url_code]);

    var title = escapeHtml(pub.title);
    if (detail) {
      title = '<a href="' + attr(detail) + '">' + title + '</a>';
    } else if (pub.url_pdf || pub.doi) {
      var primary = pub.url_pdf || 'https://doi.org/' + pub.doi;
      title =
        '<a href="' + attr(primary) + '" target="_blank" rel="noopener">' +
        title + '</a>';
    }

    var aside =
      (pub.award
        ? '<div class="pub-award">' + escapeHtml(pub.award) + '</div>'
        : '') +
      (venue
        ? '<div class="pub-venue"><em>' + escapeHtml(venue) + '</em>' +
          (year ? ', ' + year : '') + '</div>'
        : '') +
      (links.length
        ? '<div class="pub-links">' +
          links
            .map(function (l) {
              return (
                '<a class="pub-link" href="' + attr(l[1]) +
                '"' + (l[1] === detail ? '' : ' target="_blank" rel="noopener"') +
                '>' + l[0] + '</a>'
              );
            })
            .join('') +
          '</div>'
        : '');

    return (
      '<li class="pub-item"' + (full && pub.slug ? ' id="' + attr(pub.slug) + '"' : '') + '>' +
      (tag
        ? '<div class="pub-tag"><span>' + escapeHtml(tag) + '</span></div>'
        : '') +
      '<div class="pub-main">' +
      '<h3 class="pub-title">' + title + '</h3>' +
      (authors ? '<div class="pub-authors">' + authors + '</div>' : '') +
      (full && pub.abstract
        ? '<p class="pub-abstract">' + richText(pub.abstract) + '</p>'
        : '') +
      '</div>' +
      (aside ? '<div class="pub-aside">' + aside + '</div>' : '') +
      '</li>'
    );
  }

  /* limit: that many newest items, flat (home). 0: everything, by year. */
  function renderPublications(pubs, host, limit) {
    if (!host) return;
    var items = pubs.slice().sort(byDateDesc);
    host.innerHTML = limit
      ? '<ul class="pub-list">' +
        items
          .slice(0, limit)
          .map(function (pub) {
            return publicationHTML(pub, false);
          })
          .join('') +
        '</ul>'
      : groupByYear(items, 'Unpublished', 'pub-list', publicationHTML);
  }

  function projectHTML(project) {
    var tags = (project.tags || [])
      .map(function (t) {
        return '<span class="tag">' + escapeHtml(t) + '</span>';
      })
      .join('');

    var links = [];
    if (project.url_slides) links.push(['Seminar materials &rarr;', project.url_slides]);
    if (project.url_code) links.push(['Code &rarr;', project.url_code]);
    if (project.url_project) links.push(['Project &rarr;', project.url_project]);

    var title = escapeHtml(project.title);
    var primary = project.url_slides || project.url_code || project.url_project;
    if (primary) {
      title =
        '<a href="' + attr(primary) + '" target="_blank" rel="noopener">' +
        title + '</a>';
    }

    return (
      '<article class="card">' +
      '<div class="card-head">' +
      '<h3 class="card-title">' + title + '</h3>' +
      (project.note
        ? '<div class="card-note">' + escapeHtml(project.note) + '</div>'
        : '') +
      '</div>' +
      '<div class="card-body">' +
      (project.summary
        ? '<p class="card-summary">' + richText(project.summary) + '</p>'
        : '') +
      (tags ? '<div class="tags">' + tags + '</div>' : '') +
      (links.length
        ? '<div class="card-links">' +
          links
            .map(function (l) {
              return (
                '<a href="' + attr(l[1]) + '" target="_blank" rel="noopener">' +
                l[0] + '</a>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      '</div></article>'
    );
  }

  function renderProjects(projects, host) {
    if (!host) return;
    var groups = new Map();
    projects.forEach(function (project) {
      var category = project.category || 'Other Projects';
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(project);
    });
    var sections = [];
    groups.forEach(function (items, category) {
      sections.push(
        '<section class="project-list"><h2 class="section-title">' +
        escapeHtml(category) + '</h2>' + items.map(projectHTML).join('') + '</section>'
      );
    });
    host.innerHTML = sections.join('');
  }

  function renderFooter(profile) {
    var line = el('footer-line');
    if (line) {
      line.innerHTML =
        '&copy; ' + new Date().getFullYear() + ' ' +
        escapeHtml((profile && profile.name) || ME);
    }

    var contact = el('footer-contact');
    if (contact && profile && profile.email) {
      contact.innerHTML =
        '<a href="mailto:' + attr(profile.email) + '">' +
        escapeHtml(profile.email) + '</a>';
    }
  }

  /* ----------------------------------------------------------------- pages */

  var COLLECTIONS = ['news', 'publications', 'projects'];

  function renderHomeCollection(name, items) {
    if (name === 'news') {
      if (items.length) renderNews(items, el('news-list'), 3);
      else dropSection('news');
    } else if (name === 'publications') {
      var featured = items.filter(function (p) {
        return p.featured !== false;
      });
      if (featured.length) renderPublications(featured, el('publications-list'), 3);
      else dropSection('publications');
    }
  }

  function renderListPage(collection, items, failed) {
    var host = el('page-list');
    var empty = el('page-empty');

    if (!items.length) {
      if (host) host.style.display = 'none';
      if (empty) {
        if (failed) {
          empty.textContent =
            'This list could not be loaded. Reload the page to try again.';
        }
        empty.style.display = 'block';
      }
      return;
    }
    if (empty) empty.style.display = 'none';

    if (collection === 'news') renderNews(items, host, 0);
    else if (collection === 'publications') renderPublications(items, host, 0);
    else if (collection === 'projects') renderProjects(items, host);
  }

  /* Every page fetches every collection, not just the one it lists, so the nav
     is pruned identically everywhere. They are a few hundred bytes each. An
     empty collection loses even the link to the page you are standing on; that
     page is still reachable by URL and explains itself with its empty state. */
  function renderPage() {
    var collection = document.body.getAttribute('data-collection');
    var home = el('hero');
    var profileReady = fetchJSON('profile.json').then(function (profile) {
      renderFooter(profile);
      if (home) {
        renderHero(profile);
        renderAbout(profile);
      }
    });

    var lists = COLLECTIONS.map(function (name) {
      return fetchJSON(name + '.json').then(function (items) {
        // Only a successful empty response removes a nav link.
        if (items && !items.length) dropNavLink(name);
        if (collection === name) {
          renderListPage(name, items || [], !items);
          // The browser may have looked for the fragment before JSON arrived.
          if (name === 'publications' && location.hash) {
            var target = el(location.hash.slice(1));
            if (target && target.classList.contains('pub-item')) {
              target.scrollIntoView({ behavior: 'instant' });
            }
          }
        } else if (home) {
          renderHomeCollection(name, items || []);
        }
      });
    });
    // Only scroll-spy initialization waits for all sections.
    return Promise.all([profileReady].concat(lists));
  }

  function start() {
    renderPage()
      .catch(function (err) {
        console.error('Rendering failed', err);
      })
      .then(function () {
        // Does nothing while the nav has no same-page anchors. If one is added,
        // the spy has to be (re)built against the final DOM.
        if (typeof window.initScrollSpy === 'function') window.initScrollSpy();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
