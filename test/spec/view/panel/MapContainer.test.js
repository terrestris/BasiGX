Ext.Loader.syncRequire(['BasiGX.view.panel.MapContainer']);

describe('BasiGX.view.panel.MapContainer', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.panel.MapContainer).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var cfg = {
                mapComponentConfig: {
                    xtype: 'basigx-component-map',
                    appContextPath: '/resources/appContext.json'
                }
            };
            var inst = Ext.create('BasiGX.view.panel.MapContainer', cfg);
            expect(inst).to.be.a(BasiGX.view.panel.MapContainer);
            // teardown
            inst.destroy();
        });
    });

    describe('Rendered container', function() {
        var div;
        var olMap;
        var container;
        var getMapCmpStub;
        var visibleLayer;
        var hiddenLayer;

        beforeEach(function() {
            div = TestUtil.setupTestDiv();
            visibleLayer = new ol.layer.Vector({name: 'visible'});
            hiddenLayer = new ol.layer.Vector({name: 'hidden'});
            hiddenLayer.set(
                BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER, false
            );
            olMap = new ol.Map({
                view: new ol.View({center: [0, 0], zoom: 2}),
                layers: [visibleLayer, hiddenLayer]
            });
            getMapCmpStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .callsFake(function() {
                    // the container is not yet assigned while it is created
                    var cmps = Ext.ComponentQuery.query('basigx-component-map');
                    return Ext.Array.findBy(cmps, function(cmp) {
                        return cmp.getMap() === olMap;
                    });
                });
            container = Ext.create('BasiGX.view.panel.MapContainer', {
                width: 600,
                height: 400,
                renderTo: div,
                mapComponentConfig: {
                    xtype: 'basigx-component-map',
                    map: olMap
                },
                overviewMapConfig: {
                    xtype: 'gx_overviewmap',
                    hidden: true,
                    layers: []
                },
                additionalItems: [{
                    xtype: 'component',
                    itemId: 'additional',
                    html: 'additional'
                }]
            });
        });
        afterEach(function() {
            container.destroy();
            container = null;
            olMap.setTarget(null);
            getMapCmpStub.restore();
            TestUtil.teardownTestDiv(div);
        });

        it('adds the map component as mapPanel', function() {
            expect(container.mapPanel).to.be.a(BasiGX.view.component.Map);
            expect(container.mapPanel.getMap()).to.be(olMap);
        });
        it('adds menu, toolbar and additional items', function() {
            expect(container.down('basigx-panel-menu')).to.be.ok();
            var toolbar = container.down('toolbar[cls=basigx-map-tools]');
            expect(toolbar).to.be.ok();
            expect(toolbar.down('basigx-button-zoomin')).to.be.ok();
            expect(toolbar.down('basigx-button-togglelegend')).to.be.ok();
            expect(container.down('#additional')).to.be.ok();
        });
        it('connects the overview map to the map', function() {
            var ovm = container.down('gx_overviewmap');
            expect(ovm.getParentMap()).to.be(olMap);
        });
        it('adds a legend tree without hidden layers', function() {
            var legend = container.down('basigx-panel-legendtree');
            expect(legend).to.be.ok();
            var names = [];
            legend.getStore().each(function(rec) {
                names.push(rec.getOlLayer().get('name'));
            });
            expect(names).to.contain('visible');
            expect(names).to.not.contain('hidden');
        });
        it('toggles the overview map with the button', function() {
            var btn = container.down('button[cls=basigx-overview-map-button]');
            var ovm = container.down('gx_overviewmap');
            var spy = sinon.spy();
            container.on('overviewmapToggle', spy);
            var blurSpy = sinon.spy(btn, 'blur');

            btn.toggle(true);
            expect(ovm.isVisible()).to.be(true);
            expect(spy.calledWith(ovm)).to.be(true);
            expect(blurSpy.calledOnce).to.be(true);

            btn.toggle(false);
            expect(ovm.isVisible()).to.be(false);
            expect(spy.calledTwice).to.be(true);
        });
        it('adjusts scaleline and scale combo on toggle', function() {
            var scaleline = document.createElement('div');
            scaleline.className = 'ol-scale-line';
            document.body.appendChild(scaleline);
            var comboEl = {toggleCls: sinon.spy()};
            var fakeCombo = {
                getEl: function() {
                    return comboEl;
                }
            };
            var cqStub = sinon.stub(Ext.ComponentQuery, 'query')
                .callsFake(function(selector) {
                    if (selector === 'basigx-combo-scale') {
                        return [fakeCombo];
                    }
                    return cqStub.wrappedMethod.apply(
                        Ext.ComponentQuery, arguments
                    );
                });

            container.toggleScalelineAdjustment();
            container.toggleScalecomboAdjustment();
            cqStub.restore();

            var first = Ext.dom.Query.select('.ol-scale-line')[0];
            expect(Ext.fly(first).hasCls('basigx-scaline-adjusted')).to.be(
                true
            );
            expect(comboEl.toggleCls.calledWith('basigx-combo-scale-adjusted'))
                .to.be(true);
            Ext.fly(first).removeCls('basigx-scaline-adjusted');
            document.body.removeChild(scaleline);
        });
        it('does not fail without scaleline and scale combo', function() {
            var selectStub = sinon.stub(Ext.dom.Query, 'select').returns([]);
            var cqStub = sinon.stub(Ext.ComponentQuery, 'query').returns([]);
            container.toggleScalelineAdjustment();
            container.toggleScalecomboAdjustment();
            selectStub.restore();
            cqStub.restore();
            expect(selectStub.calledOnce).to.be(true);
            expect(cqStub.calledOnce).to.be(true);
        });
    });
});
