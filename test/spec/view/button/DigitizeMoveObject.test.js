Ext.Loader.syncRequire(['BasiGX.view.button.DigitizeMoveObject']);

describe('BasiGX.view.button.DigitizeMoveObject', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.DigitizeMoveObject).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.button.DigitizeMoveObject');
            expect(inst).to.be.a(BasiGX.view.button.DigitizeMoveObject);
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
            btn = Ext.create('BasiGX.view.button.DigitizeMoveObject', {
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

        /**
         * Simulates the hovering of a feature by calling the addCondition of
         * the select interaction.
         *
         * @param {ol.Feature} feature The hovered feature (or null).
         * @param {Boolean} dragging Whether the map is being dragged.
         * @return {*} The return value of the addCondition.
         */
        function hover(feature, dragging) {
            var select = btn.translateSelectInteraction;
            select.getFeatures().clear();
            if (feature) {
                select.getFeatures().push(feature);
            }
            return selectOpts.addCondition.call(select, {
                type: 'pointermove',
                dragging: dragging
            });
        }

        it('adds active select and translate interactions', function() {
            var before = map.getInteractions().getLength();
            btn.toggle(true);
            var interactions = map.getInteractions().getArray();
            expect(interactions).to.have.length(before + 2);
            expect(interactions).to.contain(btn.translateInteraction);
            expect(interactions).to.contain(btn.translateSelectInteraction);
            expect(btn.translateInteraction).to.be.an(
                ol.interaction.Translate);
            expect(btn.translateInteraction.getActive()).to.be(true);
            expect(btn.translateSelectInteraction.getActive()).to.be(true);
            expect(selectOpts.condition).to.be(
                ol.events.condition.pointerMove);
        });

        it('deactivates the interactions on untoggle', function() {
            btn.toggle(true);
            btn.toggle(false);
            expect(btn.translateInteraction.getActive()).to.be(false);
            expect(btn.translateSelectInteraction.getActive()).to.be(false);
        });

        it('fires featurechanged on translateend while pressed', function() {
            var spy = sinon.spy();
            btn.on('featurechanged', spy);
            btn.toggle(true);
            btn.translateInteraction.dispatchEvent({type: 'translateend'});
            expect(spy.calledOnce).to.be(true);
            btn.toggle(false);
            btn.translateInteraction.dispatchEvent({type: 'translateend'});
            expect(spy.calledOnce).to.be(true);
        });

        it('translates the original of a hovered clone', function() {
            btn.toggle(true);
            hover(featA.clone());
            var translateFeats = btn.translateFeatureCollection.getArray();
            expect(translateFeats).to.eql([featA]);
            // hovering the same feature again keeps the collection
            hover(featA.clone());
            expect(btn.translateFeatureCollection.getArray()).to.eql([featA]);
            // hovering another feature replaces it
            hover(featB.clone());
            expect(btn.translateFeatureCollection.getArray()).to.eql([featB]);
        });

        it('does nothing while dragging or without feature', function() {
            btn.toggle(true);
            hover(featA.clone(), true);
            expect(btn.translateFeatureCollection.getLength()).to.be(0);
            hover(null);
            expect(btn.translateFeatureCollection.getLength()).to.be(0);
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
