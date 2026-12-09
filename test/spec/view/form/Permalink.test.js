Ext.Loader.syncRequire(['BasiGX.view.form.Permalink']);

describe('BasiGX.view.form.Permalink', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.form.Permalink).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.form.Permalink');
            expect(inst).to.be.a(BasiGX.view.form.Permalink);
            // teardown
            inst.destroy();
        });

        it('can be rendered', function() {
            var inst = Ext.create('BasiGX.view.form.Permalink', {
                renderTo: Ext.getBody()
            });
            expect(inst).to.be.a(BasiGX.view.form.Permalink);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var form;
        var routeStub;
        var route;

        beforeEach(function() {
            route = 'center/1,2|zoom/3|layers/';
            routeStub = sinon.stub(BasiGX.util.Application, 'getRoute')
                .callsFake(function() {
                    return route;
                });
            form = Ext.create('BasiGX.view.form.Permalink', {
                renderTo: Ext.getBody()
            });
        });

        afterEach(function() {
            form.destroy();
            routeStub.restore();
        });

        /**
         * Returns the expected permalink for the passed route.
         *
         * @param {String} r The route.
         * @return {String} The permalink.
         */
        function expectedLink(r) {
            var loc = window.location;
            return loc.origin + loc.pathname + loc.search + '#' + r;
        }

        it('creates a permalink from the current route', function() {
            expect(form.getPermalink()).to.be(expectedLink(route));
        });

        it('shows the permalink after rendering', function() {
            var textfield = form.down('textfield');
            expect(textfield.getValue()).to.be(expectedLink(route));
            expect(textfield.getWidth()).to.be.greaterThan(20);
        });

        it('refreshes the permalink', function() {
            route = 'center/5,6|zoom/7|layers/';
            var btn = form.query('button')[0];
            btn.handler.call(btn, btn);
            expect(form.down('textfield').getValue())
                .to.be(expectedLink(route));
        });

        it('copies the permalink to the clipboard', function() {
            var copyStub = sinon.stub(
                BasiGX.util.CopyClipboard, 'copyTextToClipboard'
            );
            var btn = form.query('button')[1];
            btn.handler.call(btn, btn);
            copyStub.restore();
            expect(copyStub.calledWith(expectedLink(route))).to.be(true);
        });

        it('hides the copy button if not supported', function() {
            var util = BasiGX.util.CopyClipboard;
            var orig = util.copyToClipboardSupported;
            var btn = form.query('button')[1];
            util.copyToClipboardSupported = false;
            btn.fireEvent('initialize', btn);
            var hidden = btn.isHidden();
            util.copyToClipboardSupported = true;
            btn.fireEvent('initialize', btn);
            var shown = !btn.isHidden();
            util.copyToClipboardSupported = orig;
            expect(hidden).to.be(true);
            expect(shown).to.be(true);
        });
    });
});
