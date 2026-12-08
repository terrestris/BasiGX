Ext.Loader.syncRequire(['BasiGX.ux.ContextSensitiveHelp']);

describe('BasiGX.ux.ContextSensitiveHelp', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.ux.ContextSensitiveHelp).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var help = Ext.create('BasiGX.ux.ContextSensitiveHelp');
            expect(help).to.be.a(BasiGX.ux.ContextSensitiveHelp);
            help.destroy();
        });
    });

    describe('Behaviour', function() {
        var help;
        var div;
        var cmps;

        beforeEach(function() {
            div = TestUtil.setupTestDiv();
            cmps = [];
            help = Ext.create('BasiGX.ux.ContextSensitiveHelp', {
                existingHelpKeys: ['my-help-key', 'textfield']
            });
        });

        afterEach(function() {
            Ext.each(cmps, function(cmp) {
                cmp.destroy();
            });
            Ext.each(Ext.ComponentQuery.query(
                'window[name=contextsensitivehelp]'), function(win) {
                win.destroy();
            });
            if (!help.destroyed) {
                help.destroy();
            }
            TestUtil.teardownTestDiv(div);
        });

        /**
         * Creates a rendered panel containing a textfield (with help by
         * xtype), a component with a helpKey and one without any help.
         *
         * @return {Ext.panel.Panel} The panel.
         */
        function createPanel() {
            var panel = Ext.create('Ext.panel.Panel', {
                renderTo: div,
                items: [{
                    xtype: 'textfield',
                    itemId: 'field'
                }, {
                    xtype: 'component',
                    itemId: 'keyed',
                    helpKey: 'my-help-key',
                    html: 'keyed'
                }, {
                    xtype: 'component',
                    itemId: 'nohelp',
                    html: 'no help'
                }]
            });
            cmps.push(panel);
            return panel;
        }

        describe('component lookup', function() {
            it('finds the component of a nested element', function() {
                var panel = createPanel();
                var field = panel.down('#field');
                expect(help.getCmpFromEl(field.inputEl.dom)).to.be(field);
            });

            it('finds the component at a point', function() {
                var panel = createPanel();
                var keyed = panel.down('#keyed');
                var stub = sinon.stub(document, 'elementFromPoint')
                    .returns(keyed.getEl().dom);
                var cmp = help.getComponentFromPoint({x: 3, y: 4});
                stub.restore();
                expect(stub.calledWith(3, 4)).to.be(true);
                expect(cmp).to.be(keyed);
            });

            it('bubbles to the next component with help', function() {
                var panel = createPanel();
                expect(help.bubbleToExistingHelp(panel.down('#field')))
                    .to.be('textfield');
                expect(help.bubbleToExistingHelp(panel.down('#keyed')))
                    .to.be('my-help-key');
                expect(help.bubbleToExistingHelp(panel.down('#nohelp')))
                    .to.be(undefined);
            });
        });

        describe('#displayHelpForCoordinates (help url)', function() {
            var openStub;
            var popup;

            beforeEach(function() {
                popup = {focus: sinon.spy()};
                openStub = sinon.stub(window, 'open').returns(popup);
            });

            afterEach(function() {
                openStub.restore();
            });

            it('opens the help document at the anchor', function() {
                var panel = createPanel();
                sinon.stub(help, 'getComponentFromPoint')
                    .returns(panel.down('#field'));
                expect(help.displayHelpForCoordinates({x: 0, y: 0})).to.be(
                    true);
                expect(openStub.firstCall.args[0]).to.be(
                    '../help/index.html#textfield');
                expect(openStub.firstCall.args[1]).to.be(
                    'ContextSensitiveHelp');
                expect(popup.focus.calledOnce).to.be(true);
            });

            it('opens the help document without anchor', function() {
                var panel = createPanel();
                sinon.stub(help, 'getComponentFromPoint')
                    .returns(panel.down('#nohelp'));
                help.displayHelpForCoordinates({x: 0, y: 0});
                expect(openStub.firstCall.args[0]).to.be('../help/index.html');
            });

            it('warns if a popup blocker is active', function() {
                var panel = createPanel();
                sinon.stub(help, 'getComponentFromPoint')
                    .returns(panel.down('#field'));
                openStub.returns(null);
                var hadMsg = Ext.Msg;
                Ext.Msg = {alert: sinon.spy()};
                var alertSpy = Ext.Msg.alert;
                help.displayHelpForCoordinates({x: 0, y: 0});
                Ext.Msg = hadMsg;
                if (!hadMsg) {
                    delete Ext.Msg;
                }
                expect(alertSpy.calledOnce).to.be(true);
                expect(alertSpy.firstCall.args).to.eql([
                    help.warnPopupBlockerTitle,
                    help.warnPopupBlockerContent
                ]);
            });
        });

        describe('#displayHelpForCoordinates (component docs)', function() {
            var demoStub;

            beforeEach(function() {
                help.getHelpFromComponent = true;
                demoStub = sinon.stub(BasiGX.util.Demonstration, 'demo');
            });

            afterEach(function() {
                demoStub.restore();
            });

            /**
             * Creates a component with documentation in its viewmodel.
             *
             * @param {String} doc The documentation.
             * @param {Object[]} liveDemoConfig The optional demo config.
             * @return {Ext.Component} The component.
             */
            function createDocumented(doc, liveDemoConfig) {
                var cmp = Ext.create('Ext.Component', {
                    viewModel: {data: {documentation: doc}},
                    liveDemoConfig: liveDemoConfig
                });
                cmps.push(cmp);
                return cmp;
            }

            /**
             * Returns the help window.
             *
             * @return {Ext.window.Window} The window.
             */
            function getWin() {
                return Ext.ComponentQuery.query(
                    'window[name=contextsensitivehelp]')[0];
            }

            it('shows the documentation with a demo button', function() {
                var demoCfg = [{moveMouseTo: 'foo'}];
                var cmp = createDocumented('<b>Docs</b>', demoCfg);
                sinon.stub(help, 'getComponentFromPoint').returns(cmp);
                help.displayHelpForCoordinates({x: 0, y: 0});
                var win = getWin();
                expect(win.isVisible()).to.be(true);
                expect(win.getTitle()).to.be('Help');
                expect(win.body.dom.innerHTML).to.contain('<b>Docs</b>');
                var demoBtn = win.down('button[name=demo]');
                expect(demoBtn.isHidden()).to.be(false);
                demoBtn.handler(demoBtn);
                expect(demoStub.calledOnce).to.be(true);
                expect(demoStub.firstCall.args).to.eql([demoBtn, demoCfg]);
            });

            it('reuses an existing window', function() {
                var first = createDocumented('first', [{}]);
                var second = createDocumented('second');
                var pointStub = sinon.stub(help, 'getComponentFromPoint')
                    .returns(first);
                help.displayHelpForCoordinates({x: 0, y: 0});
                pointStub.returns(second);
                help.displayHelpForCoordinates({x: 0, y: 0});
                var wins = Ext.ComponentQuery.query(
                    'window[name=contextsensitivehelp]');
                expect(wins).to.have.length(1);
                expect(wins[0].body.dom.innerHTML).to.contain('second');
                expect(wins[0].down('button[name=demo]').isHidden()).to.be(
                    true);
                expect(wins[0].liveDemoConfig).to.be(undefined);
            });

            it('shows nothing without documentation', function() {
                var cmp = createDocumented('');
                sinon.stub(help, 'getComponentFromPoint').returns(cmp);
                help.displayHelpForCoordinates({x: 0, y: 0});
                expect(getWin()).to.be(undefined);
            });
        });

        describe('#setContextHelp', function() {
            var origKeys;

            beforeEach(function() {
                origKeys = help.existingHelpKeys.slice();
            });

            it('adds additional help keys', function() {
                help.setContextHelp(['extra-key']);
                expect(help.existingHelpKeys).to.eql(
                    origKeys.concat(['extra-key']));
                help.helpLayer.destroy();
            });

            it('shows help for the clicked point and cleans up', function() {
                var displayStub = sinon.stub(help,
                    'displayHelpForCoordinates');
                help.setContextHelp();
                var layer = help.helpLayer;
                expect(layer.dom.parentNode).to.be(document.body);
                expect(layer.getStyle('cursor')).to.be('help');
                expect(+layer.getStyle('z-index')).to.be(20000);
                layer.dom.dispatchEvent(new window.MouseEvent('click', {
                    clientX: 10,
                    clientY: 20,
                    bubbles: true
                }));
                expect(displayStub.calledOnce).to.be(true);
                var point = displayStub.firstCall.args[0];
                expect(point.x).to.be(10);
                expect(point.y).to.be(20);
                expect(layer.destroyed).to.be(true);
                expect(help.destroyed).to.be(true);
            });
        });
    });
});
