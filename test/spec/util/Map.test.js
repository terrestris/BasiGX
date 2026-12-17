Ext.Loader.syncRequire([
    'BasiGX.util.Map',
    'BasiGX.view.panel.LegendTree'
]);

describe('BasiGX.util.Map', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Map).to.not.be(undefined);
        });
    });

    describe('Scales and resolutions', function() {
        // 1 m per pixel at ~90.71 dpi
        var scaleForOneMeter = 39.37 * 90.7142857142857;

        describe('#getScaleForResolution', function() {
            it('computes the scale for metric units', function() {
                expect(BasiGX.util.Map.getScaleForResolution(1, 'm'))
                    .to.be.within(scaleForOneMeter - 1e-6,
                        scaleForOneMeter + 1e-6);
            });
            it('respects the meters per unit of degrees', function() {
                var mScale = BasiGX.util.Map.getScaleForResolution(1, 'm');
                var degScale = BasiGX.util.Map.getScaleForResolution(
                    1, 'degrees'
                );
                var mpu = ol.proj.Units.METERS_PER_UNIT.degrees;
                expect(degScale / mScale).to.be.within(mpu - 1e-6, mpu + 1e-6);
            });
        });

        describe('#getResolutionForScale', function() {
            it('is the inverse of #getScaleForResolution', function() {
                Ext.each([0.5, 1, 156543.03], function(res) {
                    var scale = BasiGX.util.Map.getScaleForResolution(
                        res, 'm'
                    );
                    var back = BasiGX.util.Map.getResolutionForScale(
                        scale, 'm'
                    );
                    expect(back).to.be.within(res - 1e-9, res + 1e-9);
                });
            });
            it('accepts the scale as string', function() {
                var got = BasiGX.util.Map.getResolutionForScale(
                    String(scaleForOneMeter), 'm'
                );
                expect(got).to.be.within(1 - 1e-9, 1 + 1e-9);
            });
        });
    });

    describe('Map based methods', function() {
        var testObjs;

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    view: new ol.View({
                        center: [0, 0],
                        resolution: 2
                    })
                }
            });
        });

        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });

        it('#getResolution returns the resolution of the view', function() {
            expect(BasiGX.util.Map.getResolution(testObjs.map)).to.be(2);
        });

        it('#getScale uses resolution and projection units', function() {
            var expected = BasiGX.util.Map.getScaleForResolution(2, 'm');
            expect(BasiGX.util.Map.getScale(testObjs.map)).to.be(expected);
        });

        describe('#getMapComponent', function() {
            it('finds the default map component', function() {
                expect(BasiGX.util.Map.getMapComponent())
                    .to.be(testObjs.mapComponent);
            });
            it('finds the map component by xtype', function() {
                expect(BasiGX.util.Map.getMapComponent('basigx-component-map'))
                    .to.be(testObjs.mapComponent);
            });
            it('falls back to the default for unknown xtypes', function() {
                expect(BasiGX.util.Map.getMapComponent('no-such-xtype'))
                    .to.be(testObjs.mapComponent);
            });
        });
    });

    describe('#getLegendTreePanel', function() {
        it('returns undefined without legend tree', function() {
            expect(BasiGX.util.Map.getLegendTreePanel()).to.be(undefined);
            expect(BasiGX.util.Map.getLegendTreePanel('no-such-xtype'))
                .to.be(undefined);
        });
        it('finds a legend tree by xtype or default', function() {
            var legend = Ext.create('BasiGX.view.panel.LegendTree');
            expect(BasiGX.util.Map.getLegendTreePanel())
                .to.be(legend);
            expect(BasiGX.util.Map.getLegendTreePanel('no-such-xtype'))
                .to.be(legend);
            expect(BasiGX.util.Map.getLegendTreePanel(
                'basigx-panel-legendtree')).to.be(legend);
            legend.destroy();
        });
    });
});
