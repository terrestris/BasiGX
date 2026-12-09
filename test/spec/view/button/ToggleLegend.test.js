Ext.Loader.syncRequire(['BasiGX.view.button.ToggleLegend']);

describe('BasiGX.view.button.ToggleLegend', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.ToggleLegend).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var btn = Ext.create('BasiGX.view.button.ToggleLegend');
            expect(btn).to.be.a(BasiGX.view.button.ToggleLegend);
            // teardown
            btn.destroy();
        });
    });
    describe('Handler', function() {
        var btn;
        var panel;
        var legendStub;

        beforeEach(function() {
            panel = {
                collapsed: false,
                getCollapsed: function() {
                    return this.collapsed;
                },
                expand: sinon.spy(),
                collapse: sinon.spy()
            };
            legendStub = sinon.stub(BasiGX.util.Map, 'getLegendTreePanel')
                .returns(panel);
            btn = Ext.create('BasiGX.view.button.ToggleLegend', {
                legendTreeXType: 'my-legendtree'
            });
        });

        afterEach(function() {
            legendStub.restore();
            btn.destroy();
        });

        it('collapses an expanded legend panel', function() {
            var blurSpy = sinon.spy(btn, 'blur');
            btn.handler(btn);
            expect(legendStub.calledWith('my-legendtree')).to.be(true);
            expect(panel.collapse.calledOnce).to.be(true);
            expect(panel.expand.called).to.be(false);
            expect(blurSpy.calledOnce).to.be(true);
            blurSpy.restore();
        });

        it('expands a collapsed legend panel', function() {
            panel.collapsed = true;
            btn.handler(btn);
            expect(panel.expand.calledOnce).to.be(true);
            expect(panel.collapse.called).to.be(false);
        });

        it('does nothing without legend panel', function() {
            legendStub.returns(undefined);
            var blurSpy = sinon.spy(btn, 'blur');
            btn.handler(btn);
            expect(blurSpy.called).to.be(false);
            blurSpy.restore();
        });
    });
});
