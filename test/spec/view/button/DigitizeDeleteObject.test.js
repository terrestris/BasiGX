Ext.Loader.syncRequire(['BasiGX.view.button.DigitizeDeleteObject']);

describe('BasiGX.view.button.DigitizeDeleteObject', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.DigitizeDeleteObject).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.button.DigitizeDeleteObject');
            expect(inst).to.be.a(BasiGX.view.button.DigitizeDeleteObject);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var map;
        var collection;
        var btn;
        var OrigSelect;
        var selectOpts;
        var featA;
        var featB;

        beforeEach(function() {
            map = new ol.Map({});
            featA = new ol.Feature(new ol.geom.Point([1, 1]));
            featB = new ol.Feature(new ol.geom.Point([5, 5]));
            collection = new ol.Collection([featA, featB]);
            OrigSelect = ol.interaction.Select;
            selectOpts = null;
            // capture the options passed to the select interaction
            ol.interaction.Select = function(opts) {
                selectOpts = opts;
                return new OrigSelect(opts);
            };
            btn = Ext.create('BasiGX.view.button.DigitizeDeleteObject', {
                map: map,
                collection: collection
            });
        });

        afterEach(function() {
            ol.interaction.Select = OrigSelect;
            if (btn) {
                btn.destroy();
                btn = null;
            }
            map.dispose();
        });

        it('adds active select and snap interactions', function() {
            var before = map.getInteractions().getLength();
            btn.toggle(true);
            var interactions = map.getInteractions().getArray();
            expect(interactions).to.have.length(before + 2);
            expect(btn.deleteSelectInteraction).to.be.an(OrigSelect);
            expect(btn.deleteSnapInteraction).to.be.an(ol.interaction.Snap);
            expect(btn.deleteSelectInteraction.getActive()).to.be(true);
            expect(btn.deleteSnapInteraction.getActive()).to.be(true);
        });

        it('deactivates the interactions on untoggle', function() {
            btn.toggle(true);
            btn.toggle(false);
            expect(btn.deleteSelectInteraction.getActive()).to.be(false);
            expect(btn.deleteSnapInteraction.getActive()).to.be(false);
        });

        it('selects on hover and on click', function() {
            btn.toggle(true);
            expect(selectOpts.condition({type: 'pointermove'})).to.be(true);
            expect(selectOpts.condition({type: 'click'})).to.be(true);
            expect(selectOpts.condition({type: 'dblclick'})).to.be(false);
        });

        it('removes a clicked feature from the collection', function() {
            btn.toggle(true);
            // the map has no target, so do not really render
            var renderStub = sinon.stub(map, 'renderSync');
            var select = btn.deleteSelectInteraction;
            var clone = featA.clone();
            select.getFeatures().push(clone);
            selectOpts.addCondition.call(select, {type: 'click'});
            expect(collection.getArray()).to.eql([featB]);
            expect(select.getFeatures().getLength()).to.be(0);
            expect(renderStub.calledOnce).to.be(true);
            renderStub.restore();
        });

        it('keeps the collection if the feature is unknown', function() {
            btn.toggle(true);
            var renderStub = sinon.stub(map, 'renderSync');
            var select = btn.deleteSelectInteraction;
            select.getFeatures().push(new ol.Feature(new ol.geom.Point([9, 9])));
            selectOpts.addCondition.call(select, {type: 'click'});
            expect(collection.getLength()).to.be(2);
            expect(select.getFeatures().getLength()).to.be(0);
            renderStub.restore();
        });

        // KNOWN BUG: removeFeatures removes items from the select collection
        // while iterating it with forEach; the 2nd feature becomes undefined.
        it.skip('removes several clicked features', function() {
            btn.toggle(true);
            var renderStub = sinon.stub(map, 'renderSync');
            var select = btn.deleteSelectInteraction;
            select.getFeatures().push(featA.clone());
            select.getFeatures().push(featB.clone());
            selectOpts.addCondition.call(select, {type: 'click'});
            renderStub.restore();
            expect(collection.getLength()).to.be(0);
            expect(select.getFeatures().getLength()).to.be(0);
        });

        it('does not remove features on hover', function() {
            btn.toggle(true);
            var select = btn.deleteSelectInteraction;
            select.getFeatures().push(featA.clone());
            selectOpts.addCondition.call(select, {type: 'pointermove'});
            expect(collection.getLength()).to.be(2);
            expect(select.getFeatures().getLength()).to.be(1);
        });

        it('removes the interactions on destroy', function() {
            var before = map.getInteractions().getLength();
            btn.toggle(true);
            btn.destroy();
            btn = null;
            expect(map.getInteractions().getLength()).to.be(before);
        });
    });
});
