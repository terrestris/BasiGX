Ext.Loader.syncRequire(['BasiGX.view.window.MergeWindow']);

describe('BasiGX.view.window.MergeWindow', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.window.MergeWindow).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var cfg = {
                sourceLayer: new ol.layer.Vector({
                    source: new ol.source.Vector()
                }),
                targetLayer: new ol.layer.Vector({
                    source: new ol.source.Vector()
                })
            };
            var inst = Ext.create('BasiGX.view.window.MergeWindow', cfg);
            expect(inst).to.be.a(BasiGX.view.window.MergeWindow);
            // teardown
            inst.destroy();
        });
    });

    describe('Merging', function() {
        var win;
        var sourceLayer;
        var targetLayer;
        var extraLayer;
        var mergedSpy;

        /**
         * Creates a vector layer with one feature with the given properties.
         *
         * @param {Object} props The properties of the feature.
         * @param {String} id The id of the feature.
         * @return {ol.layer.Vector} The layer.
         */
        function makeLayer(props, id) {
            var feat = new ol.Feature(Ext.apply({
                geometry: new ol.geom.Point([1, 2])
            }, props));
            feat.setId(id);
            return new ol.layer.Vector({
                source: new ol.source.Vector({features: [feat]})
            });
        }

        /**
         * Returns the combo for the given target attribute.
         *
         * @param {String} attr The target attribute.
         * @return {Ext.form.field.ComboBox} The combo.
         */
        function getCombo(attr) {
            var combo = null;
            Ext.each(win.query('combo'), function(c) {
                if (c.up().down('label').text === attr) {
                    combo = c;
                }
            });
            return combo;
        }

        /**
         * Returns the values the multiselect currently offers.
         *
         * @return {String[]} The values.
         */
        function getOffered() {
            var values = [];
            win.down('multiselect').getStore().each(function(rec) {
                values.push(rec.get('field1'));
            });
            return values;
        }

        beforeEach(function() {
            sourceLayer = makeLayer(
                {name: 'Source', kind: 'river', extra: 42}, 's1'
            );
            targetLayer = makeLayer({name: 'Target', type: 'lake'}, 't1');
            extraLayer = new ol.layer.Vector({source: new ol.source.Vector()});
            mergedSpy = sinon.spy();
            win = Ext.create('BasiGX.view.window.MergeWindow', {
                sourceLayer: sourceLayer,
                targetLayer: targetLayer,
                extraTargetLayers: [extraLayer],
                mergedFeaturesFn: mergedSpy
            });
        });

        afterEach(function() {
            if (win && !win.destroyed) {
                win.destroy();
            }
            win = null;
        });

        it('offers a combo per target attribute', function() {
            var labels = Ext.Array.map(win.query('label'), function(l) {
                return l.text;
            });
            expect(labels).to.contain('name');
            expect(labels).to.contain('type');
            expect(win.query('combo').length).to.be(2);
            // same attribute names are mapped automatically
            expect(getCombo('name').getValue()).to.be('name');
            expect(getCombo('type').getValue()).to.not.be.ok();
        });

        it('offers only unmapped attributes for copying', function() {
            expect(getOffered()).to.eql(['extra', 'kind']);
            getCombo('type').setValue('kind');
            expect(getOffered()).to.eql(['extra']);
        });

        it('merges the features into the target layers', function() {
            getCombo('type').setValue('kind');
            var multiselect = win.down('multiselect');
            multiselect.setValue(['extra']);
            var applyBtn = win.query('buttongroup button')[0];
            applyBtn.handler.call(applyBtn);

            var feats = targetLayer.getSource().getFeatures();
            expect(feats.length).to.be(2);
            var merged = targetLayer.getSource()
                .getFeatureById('converted_s1');
            expect(merged.get('name')).to.be('Source');
            expect(merged.get('type')).to.be('river');
            expect(merged.get('extra')).to.be(42);
            expect(merged.get('kind')).to.be(undefined);
            expect(extraLayer.getSource().getFeatures()).to.eql([merged]);
            expect(mergedSpy.calledWith([merged])).to.be(true);
            expect(win.destroyed).to.be(true);
        });

        it('can be cancelled', function() {
            var cancelBtn = win.query('buttongroup button')[1];
            cancelBtn.handler.call(cancelBtn);
            expect(win.destroyed).to.be(true);
            expect(targetLayer.getSource().getFeatures().length).to.be(1);
            expect(mergedSpy.called).to.be(false);
        });
    });
});
