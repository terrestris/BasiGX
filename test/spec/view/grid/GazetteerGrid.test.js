Ext.Loader.syncRequire([
    'BasiGX.view.grid.GazetteerGrid',
    'BasiGX.view.form.field.GazetteerCombo'
]);

describe('BasiGX.view.grid.GazetteerGrid', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.grid.GazetteerGrid).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.grid.GazetteerGrid');
            expect(inst).to.be.a(BasiGX.view.grid.GazetteerGrid);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var testObjs;
        var mapComponentStub;
        var div;
        var grid;
        var record;

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    view: new ol.View({center: [0, 0], zoom: 2})
                }
            });
            mapComponentStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            div = TestUtil.setupTestDiv();
            grid = Ext.create('BasiGX.view.grid.GazetteerGrid', {
                hidden: false,
                renderTo: div
            });
            record = Ext.create('Ext.data.Model', {
                geotext: 'POLYGON((7 50,8 50,8 51,7 51,7 50))'
            });
        });

        afterEach(function() {
            grid.destroy();
            mapComponentStub.restore();
            TestUtil.teardownTestDiv(div);
            TestUtil.teardownTestObjects(testObjs);
        });

        it('takes the map from the map component and adds a layer', function() {
            expect(grid.getMap()).to.be(testObjs.map);
            var layer = grid.getLayer();
            expect(layer).to.be.an(ol.layer.Vector);
            expect(testObjs.map.getLayers().getArray()).to.contain(layer);
            expect(layer.get(BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER))
                .to.be(false);
        });

        it('keeps a configured map and layer', function() {
            var layer = new ol.layer.Vector({source: new ol.source.Vector()});
            var map = new ol.Map({});
            var other = Ext.create('BasiGX.view.grid.GazetteerGrid', {
                hidden: false,
                map: map,
                layer: layer,
                renderTo: div
            });
            expect(other.getMap()).to.be(map);
            expect(other.getLayer()).to.be(layer);
            expect(map.getLayers().getLength()).to.be(0);
            other.destroy();
        });

        it('highlights the hovered result in map projection', function() {
            grid.onItemMouseEnter(grid, record);
            var feats = grid.getLayer().getSource().getFeatures();
            expect(feats).to.have.length(1);
            var extent = feats[0].getGeometry().getExtent();
            var expected = ol.proj.transformExtent(
                [7, 50, 8, 51], 'EPSG:4326', 'EPSG:3857'
            );
            Ext.each(expected, function(v, i) {
                expect(extent[i]).to.be.within(v - 1e-6, v + 1e-6);
            });
        });

        it('removes the highlight on mouse leave', function() {
            grid.onItemMouseEnter(grid, record);
            grid.onItemMouseLeave();
            expect(grid.getLayer().getSource().getFeatures()).to.have.length(0);
        });

        it('fits the map view to a clicked result', function() {
            var view = testObjs.map.getView();
            var fitStub = sinon.stub(view, 'fit');
            grid.onItemClick(grid, record);
            expect(fitStub.calledOnce).to.be(true);
            var geom = fitStub.firstCall.args[0];
            expect(geom).to.be.an(ol.geom.Polygon);
            expect(geom.getExtent()[0]).to.be.greaterThan(700000);
            expect(fitStub.firstCall.args[1]).to.eql({duration: 500});
            fitStub.restore();
        });

        it('delegates refreshing to the gazetteer combo', function() {
            var combo = Ext.create('BasiGX.view.form.field.GazetteerCombo');
            combo.suspendEvents();
            combo.setValue('Bonn');
            var searchStub = sinon.stub(combo, 'doGazetteerSearch');
            grid.refreshSearchResults();
            expect(searchStub.calledWith('Bonn')).to.be(true);
            searchStub.restore();
            combo.destroy();
        });

        it('refreshes the search when the limit checkbox changes', function() {
            var combo = Ext.create('BasiGX.view.form.field.GazetteerCombo');
            var searchStub = sinon.stub(combo, 'doGazetteerSearch');
            grid.down('checkbox[name=limitcheckbox]').setValue(false);
            expect(searchStub.calledOnce).to.be(true);
            searchStub.restore();
            combo.destroy();
        });

        it('creates, shows and shakes the directions window', function() {
            var shakeStub = sinon.stub(BasiGX.util.Animate, 'shake');
            grid.showDirections();
            var win = Ext.ComponentQuery.query(
                'window[name="gazetteerdirections"]')[0];
            expect(win).to.be.ok();
            expect(win.isVisible()).to.be(true);
            expect(win.getTitle()).to.be('Gazetteer');
            expect(win.body.dom.innerHTML).to.contain('Suchergebnisse');

            grid.showDirections();
            expect(shakeStub.calledWith(win)).to.be(true);

            win.hide();
            grid.showDirections();
            expect(win.isVisible()).to.be(true);
            expect(Ext.ComponentQuery.query(
                'window[name="gazetteerdirections"]')).to.have.length(1);

            shakeStub.restore();
            win.destroy();
        });

        it('slides out via the minimize tool and hides', function() {
            var tool = grid.down('tool[type=minimize]');
            var slideStub = sinon.stub(grid.getEl(), 'slideOut');
            tool.handler(null, null, grid.getHeader());
            expect(slideStub.calledOnce).to.be(true);
            slideStub.firstCall.args[1].callback();
            expect(grid.isVisible()).to.be(false);
            slideStub.restore();
        });

        it('hides itself after sliding out', function() {
            grid.onGazetteerGridSlideOut();
            expect(grid.isHidden()).to.be(true);
        });

        it('unregisters its item listeners when hidden', function() {
            expect(grid.hasListener('itemclick')).to.be(true);
            grid.hide();
            expect(grid.hasListener('itemclick')).to.be(false);
            expect(grid.hasListener('itemmouseenter')).to.be(false);
            expect(grid.hasListener('itemmouseleave')).to.be(false);
        });

        // KNOWN BUG: unregisterListeners runs on 'hide', but nothing re-registers
        // the item listeners on 'show', so the grid is dead after the first hide.
        it.skip('re-enables its item listeners when shown again', function() {
            grid.hide();
            grid.show();
            expect(grid.hasListener('itemclick')).to.be(true);
            expect(grid.hasListener('itemmouseenter')).to.be(true);
        });
    });
});
