Ext.Loader.syncRequire([
    'BasiGX.view.form.field.GazetteerCombo',
    'BasiGX.view.grid.GazetteerGrid'
]);

describe('BasiGX.view.form.field.GazetteerCombo', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.form.field.GazetteerCombo).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.form.field.GazetteerCombo');
            expect(inst).to.be.a(BasiGX.view.form.field.GazetteerCombo);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var testObjs;
        var mapComponentStub;
        var div;
        var combo;
        var grid;
        var loadStub;

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    view: new ol.View({center: [0, 0], zoom: 4})
                }
            });
            mapComponentStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            div = TestUtil.setupTestDiv();
            grid = Ext.create('BasiGX.view.grid.GazetteerGrid', {
                map: testObjs.map,
                renderTo: div
            });
            loadStub = sinon.stub(grid.getStore(), 'load');
            combo = Ext.create('BasiGX.view.form.field.GazetteerCombo', {
                renderTo: div
            });
        });

        afterEach(function() {
            loadStub.restore();
            if (combo.nav) {
                combo.nav.destroy();
            }
            combo.destroy();
            grid.destroy();
            mapComponentStub.restore();
            TestUtil.teardownTestDiv(div);
            TestUtil.teardownTestObjects(testObjs);
        });

        it('clears its value when ESC is pressed', function() {
            var clearStub = sinon.stub(combo, 'clearValue');
            // re-create the key navigation so that it uses the stub
            if (combo.nav) {
                combo.nav.destroy();
            }
            combo.onBoxReady();
            expect(combo.nav).to.be.an(Ext.util.KeyNav);
            var evt = document.createEvent('Event');
            evt.initEvent('keydown', true, true);
            evt.keyCode = 27;
            combo.el.dom.dispatchEvent(evt);
            expect(clearStub.calledOnce).to.be(true);
            clearStub.restore();
        });

        it('searches restricted to the map extent by default', function() {
            combo.doGazetteerSearch('Bonn');
            var proxy = grid.getStore().getProxy();
            expect(grid.isVisible()).to.be(true);
            expect(proxy.getExtraParams().q).to.be('Bonn');
            var bbox = proxy.getExtraParams().viewboxlbrt.split(',');
            expect(bbox).to.have.length(4);
            Ext.each(bbox, function(coord) {
                expect(isNaN(parseFloat(coord))).to.be(false);
            });
            expect(loadStub.calledOnce).to.be(true);
        });

        it('searches without bbox if the limit checkbox is off', function() {
            var cb = grid.down('checkbox[name=limitcheckbox]');
            cb.suspendEvents();
            cb.setValue(false);
            cb.resumeEvents();
            combo.doGazetteerSearch('Köln');
            var params = grid.getStore().getProxy().getExtraParams();
            expect(params.q).to.be('Köln');
            expect(params.viewboxlbrt).to.be(null);
            expect(loadStub.calledOnce).to.be(true);
        });

        it('aborts the previous request', function() {
            var abortStub = sinon.stub(Ext.Ajax, 'abort');
            var latest = {id: 4711};
            grid.getStore()._lastRequest = latest;
            combo.doGazetteerSearch('Bonn');
            expect(abortStub.calledWith(latest)).to.be(true);
            abortStub.restore();
        });

        it('shows the grid and searches on value change', function() {
            var searchStub = sinon.stub(combo, 'doGazetteerSearch');
            grid.hide();
            combo.onComboValueChange(combo, 'Bonn');
            expect(grid.isVisible()).to.be(true);
            expect(searchStub.calledWith('Bonn')).to.be(true);
            searchStub.restore();
        });

        it('slides the grid out when the value is cleared', function() {
            grid.show();
            var slideStub = sinon.stub(grid.getEl(), 'slideOut');
            var searchStub = sinon.stub(combo, 'doGazetteerSearch');
            combo.onComboValueChange(combo, '');
            expect(searchStub.called).to.be(false);
            expect(slideStub.calledOnce).to.be(true);
            var opts = slideStub.firstCall.args[1];
            expect(slideStub.firstCall.args[0]).to.be('t');
            expect(opts.callback).to.be(grid.onGazetteerGridSlideOut);
            expect(opts.scope).to.be(grid);
            slideStub.restore();
            searchStub.restore();
        });
    });

    describe('Without a grid', function() {
        it('does nothing when the value is cleared', function() {
            var combo = Ext.create('BasiGX.view.form.field.GazetteerCombo');
            expect(function() {
                combo.onComboValueChange(combo, null);
            }).to.not.throwException();
            combo.destroy();
        });
    });
});
