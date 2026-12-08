/* dc-lite: a small runtime for the Fading West Construction pages.
   Renders the page template, binds {{ values }}, events, <sc-if> and <sc-for>,
   and re-renders in place when a component calls setState(). */
(function () {
  'use strict';
  var LITERAL = { 'true': true, 'false': false, 'null': null };
  var BOOL_ATTRS = { hidden: 1, disabled: 1, checked: 1, selected: 1, required: 1, readonly: 1, open: 1, multiple: 1 };
  var EVENT_MAP = { focus: 'focusin', blur: 'focusout' };

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch, cb) {
    var next = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    if (next) Object.assign(this.state, next);
    var self = this;
    if (cb) (self.__cbs = self.__cbs || []).push(cb);
    if (self.__queued) return;
    self.__queued = true;
    Promise.resolve().then(function () {
      self.__queued = false;
      if (self.__render) self.__render();
      var cbs = self.__cbs || []; self.__cbs = [];
      cbs.forEach(function (f) { f(); });
    });
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__render) this.__render(); };
  window.DCLogic = DCLogic;

  function lookup(scope, path) {
    path = path.trim();
    if (path in LITERAL) return LITERAL[path];
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  var SINGLE = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;
  var ANY = /\{\{\s*([^}]*?)\s*\}\}/g;
  function evaluate(str, scope) {
    var m = str.match(SINGLE);
    if (m) return lookup(scope, m[1]);
    return str.replace(ANY, function (_, p) { var v = lookup(scope, p); return v == null ? '' : String(v); });
  }
  var NOOP = { nodes: [], update: function () {} };

  function compileChildren(parent) {
    var kids = [];
    for (var c = parent.firstChild; c; c = c.nextSibling) kids.push(compile(c));
    return {
      get nodes() { var out = []; kids.forEach(function (k) { out.push.apply(out, k.nodes); }); return out; },
      update: function (s) { kids.forEach(function (k) { k.update(s); }); }
    };
  }

  function compile(tpl) {
    if (tpl.nodeType === 3) {
      var text = tpl.nodeValue;
      var tn = document.createTextNode(text);
      if (text.indexOf('{{') < 0) return { nodes: [tn], update: function () {} };
      var last = null;
      return { nodes: [tn], update: function (s) { var v = evaluate(text, s); v = v == null ? '' : String(v); if (v !== last) { tn.nodeValue = v; last = v; } } };
    }
    if (tpl.nodeType !== 1) return NOOP;
    var tag = tpl.localName;

    if (tag === 'sc-if') {
      var cond = tpl.getAttribute('value') || '';
      var anchor = document.createComment('if');
      var body = null, shown = false;
      return {
        get nodes() { return shown ? [anchor].concat(body.nodes) : [anchor]; },
        update: function (s) {
          var on = !!evaluate(cond, s);
          if (on) {
            if (!body) body = compileChildren(tpl);
            if (!shown) { var ns = body.nodes, ref = anchor; shown = true; ns = body.nodes; ns.forEach(function (n) { ref.parentNode.insertBefore(n, ref.nextSibling); ref = n; }); shown = true; }
            body.update(s);
          } else if (shown) { body.nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); }); shown = false; }
        }
      };
    }

    if (tag === 'sc-for') {
      var listExpr = tpl.getAttribute('list') || '', asName = tpl.getAttribute('as') || 'item';
      var start = document.createComment('for'), items = [];
      return {
        get nodes() { var out = [start]; items.forEach(function (it) { out.push.apply(out, it.nodes); }); return out; },
        update: function (s) {
          items.forEach(function (it) { it.nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); }); });
          items = [];
          var list = evaluate(listExpr, s) || [], ref = start;
          Array.prototype.forEach.call(list, function (item, i) {
            var scope = Object.create(s); scope[asName] = item; scope.index = i;
            var inst = compileChildren(tpl);
            inst.nodes.forEach(function (n) { ref.parentNode.insertBefore(n, ref.nextSibling); ref = n; });
            inst.update(scope);
            items.push(inst);
          });
        }
      };
    }

    var el = tpl.cloneNode(false);
    var ups = [], scope = null, refFn = null;
    Array.prototype.slice.call(tpl.attributes).forEach(function (a) {
      var name = a.name, val = a.value;
      if (name.indexOf('hint-') === 0) { el.removeAttribute(name); return; }
      if (val.indexOf('{{') < 0) return;
      el.removeAttribute(name);
      if (name.length > 2 && name.slice(0, 2) === 'on') {
        var evt = name.slice(2).toLowerCase(); evt = EVENT_MAP[evt] || evt;
        el.addEventListener(evt, function (e) { var fn = scope && evaluate(val, scope); if (typeof fn === 'function') return fn(e); });
        return;
      }
      if (name === 'ref') { ups.push(function (s) { var fn = evaluate(val, s); if (typeof fn === 'function' && fn !== refFn) { refFn = fn; fn(el); } }); return; }
      var lastV;
      ups.push(function (s) {
        var v = evaluate(val, s);
        if (BOOL_ATTRS[name]) { v = !!v && v !== 'false'; if (v === lastV) return; lastV = v; if (v) el.setAttribute(name, ''); else el.removeAttribute(name); if (name in el) el[name] = v; return; }
        if (v == null) { if (lastV !== null) { el.removeAttribute(name); lastV = null; } return; }
        v = String(v); if (v === lastV) return; lastV = v;
        el.setAttribute(name, v);
        if (name === 'value' && 'value' in el) el.value = v;
      });
    });
    var kids = compileChildren(tpl.content || tpl);
    kids.nodes.forEach(function (n) { el.appendChild(n); });
    return { nodes: [el], update: function (s) { scope = s; ups.forEach(function (u) { u(s); }); kids.update(s); } };
  }

  function mount(Cls, template, host) {
    var comp = new Cls({});
    if (!comp.state) comp.state = {};
    var root = compileChildren(template.content);
    root.nodes.forEach(function (n) { host.appendChild(n); });
    comp.__render = function () { root.update(comp.renderVals ? comp.renderVals() || {} : {}); };
    comp.__render();
    if (comp.componentDidMount) comp.componentDidMount();
    window.addEventListener('pagehide', function () { if (comp.componentWillUnmount) comp.componentWillUnmount(); });
    return comp;
  }
  window.DCLite = { mount: mount };
})();
