Ext.Loader.syncRequire(['BasiGX.view.grid.MultiSearchGazetteerGrid']);

describe('BasiGX.view.grid.MultiSearchGazetteerGrid', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.grid.MultiSearchGazetteerGrid).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.grid.MultiSearchGazetteerGrid');
            expect(inst).to.be.a(BasiGX.view.grid.MultiSearchGazetteerGrid);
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
                    view: new ol.View({center: [0, 0], zoom: 4})
                }
            });
            mapComponentStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            div = TestUtil.setupTestDiv();
            grid = Ext.create('BasiGX.view.grid.MultiSearchGazetteerGrid', {
                renderTo: div
            });
            record = Ext.create('Ext.data.Model', {
                geotext: 'POINT(7.1 50.7)'
            });
        });

        afterEach(function() {
            grid.destroy();
            mapComponentStub.restore();
            TestUtil.teardownTestDiv(div);
            TestUtil.teardownTestObjects(testObjs);
        });

        it('adds a hidden highlight layer to the map', function() {
            expect(grid.getMap()).to.be(testObjs.map);
            var layer = grid.getLayer();
            expect(testObjs.map.getLayers().getArray()).to.contain(layer);
            expect(layer.get(BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER))
                .to.be(false);
        });

        it('keeps a configured map and layer', function() {
            var map = new ol.Map({});
            var layer = new ol.layer.Vector({source: new ol.source.Vector()});
            var other = Ext.create('BasiGX.view.grid.MultiSearchGazetteerGrid', {
                map: map,
                layer: layer,
                renderTo: div
            });
            expect(other.getMap()).to.be(map);
            expect(other.getLayer()).to.be(layer);
            expect(map.getLayers().getLength()).to.be(0);
            other.destroy();
        });

        it('registers item listeners while visible only', function() {
            expect(grid.hasListener('itemclick')).to.be(true);
            grid.hide();
            expect(grid.hasListener('itemclick')).to.be(false);
            expect(grid.hasListener('itemmouseenter')).to.be(false);
            grid.show();
            expect(grid.hasListener('itemclick')).to.be(true);
            expect(grid.hasListener('itemmouseleave')).to.be(true);
        });

        it('highlights a hovered result and removes it again', function() {
            grid.onItemMouseEnter(grid, record);
            var feats = grid.getLayer().getSource().getFeatures();
            expect(feats).to.have.length(1);
            var expected = ol.proj.fromLonLat([7.1, 50.7]);
            var coord = feats[0].getGeometry().getCoordinates();
            expect(coord[0]).to.be.within(expected[0] - 1e-6, expected[0] + 1e-6);
            expect(coord[1]).to.be.within(expected[1] - 1e-6, expected[1] + 1e-6);
            grid.onItemMouseLeave();
            expect(grid.getLayer().getSource().getFeatures()).to.have.length(0);
        });

        it('fits the view to a clicked result', function() {
            var fitStub = sinon.stub(testObjs.map.getView(), 'fit');
            grid.onItemClick(grid, record);
            expect(fitStub.calledOnce).to.be(true);
            expect(fitStub.firstCall.args[0]).to.be.an(ol.geom.Point);
            expect(fitStub.firstCall.args[1]).to.eql({duration: 500});
            fitStub.restore();
        });

        describe('#doGazetteerSearch', function() {
            var loadStub;
            var abortStub;

            beforeEach(function() {
                loadStub = sinon.stub(grid.getStore(), 'load');
                abortStub = sinon.stub(Ext.Ajax, 'abort');
            });

            afterEach(function() {
                loadStub.restore();
                abortStub.restore();
            });

            it('loads results limited to the visible extent', function() {
                var last = {id: 1};
                grid.getStore()._lastRequest = last;
                var expandSpy = sinon.spy(grid, 'expand');
                grid.doGazetteerSearch('Bonn', true);
                expect(expandSpy.calledOnce).to.be(true);
                expandSpy.restore();
                var params = grid.getStore().getProxy().getExtraParams();
                expect(abortStub.calledWith(last)).to.be(true);
                expect(params.q).to.be('Bonn');
                var map = testObjs.map;
                var expected = ol.proj.transformExtent(
                    map.getView().calculateExtent(map.getSize()),
                    'EPSG:3857', 'EPSG:4326');
                expect(params.viewboxlbrt).to.be(expected.toString());
                expect(loadStub.calledOnce).to.be(true);
            });

            it('loads unlimited results', function() {
                grid.doGazetteerSearch('Bonn', false);
                var params = grid.getStore().getProxy().getExtraParams();
                expect(params.viewboxlbrt).to.be(null);
                expect(loadStub.calledOnce).to.be(true);
            });
        });
    });
});
