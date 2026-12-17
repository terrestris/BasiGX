Ext.Loader.syncRequire([
    'BasiGX.view.button.DigitizeCopyObject',
    'BasiGX.util.Animate'
]);

describe('BasiGX.view.button.DigitizeCopyObject', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.DigitizeCopyObject).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.button.DigitizeCopyObject');
            expect(inst).to.be.a(BasiGX.view.button.DigitizeCopyObject);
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
        var moveStub;
        var styleFn;

        beforeEach(function() {
            map = new ol.Map({});
            collection = new ol.Collection();
            styleFn = function() {};
            OrigSelect = ol.interaction.Select;
            selectOpts = null;
            // capture the options passed to the select interaction
            ol.interaction.Select = function(opts) {
                selectOpts = opts;
                return new OrigSelect(opts);
            };
            moveStub = sinon.stub(BasiGX.util.Animate, 'moveFeature');
            btn = Ext.create('BasiGX.view.button.DigitizeCopyObject', {
                map: map,
                collection: collection,
                styleFn: styleFn
            });
        });

        afterEach(function() {
            ol.interaction.Select = OrigSelect;
            moveStub.restore();
            if (btn) {
                btn.destroy();
                btn = null;
            }
            map.dispose();
        });

        it('adds an active select interaction', function() {
            btn.toggle(true);
            var select = btn.copySelectInteraction;
            expect(select).to.be.an(OrigSelect);
            expect(map.getInteractions().getArray()).to.contain(select);
            expect(select.getActive()).to.be(true);
            btn.toggle(false);
            expect(select.getActive()).to.be(false);
        });

        it('selects on hover and on click', function() {
            btn.toggle(true);
            expect(selectOpts.condition({type: 'pointermove'})).to.be(true);
            expect(selectOpts.condition({type: 'click'})).to.be(true);
            expect(selectOpts.condition({type: 'dblclick'})).to.be(false);
        });

        it('animates a copy of a clicked feature into the collection',
            function() {
                btn.toggle(true);
                var select = btn.copySelectInteraction;
                var feat = new ol.Feature(new ol.geom.Point([3, 4]));
                select.getFeatures().push(feat);
                selectOpts.addCondition.call(select, {type: 'click'});
                expect(moveStub.calledOnce).to.be(true);
                var args = moveStub.firstCall.args;
                var copy = args[0];
                expect(copy).to.not.be(feat);
                expect(copy.getGeometry().getCoordinates()).to.eql([3, 4]);
                expect(args[1]).to.be(500);
                expect(args[2]).to.be(100);
                expect(args[3]).to.be(styleFn);
                expect(select.getFeatures().getLength()).to.be(0);
                // the animation callback adds the final feature
                args[5](copy);
                expect(collection.getArray()).to.eql([copy]);
            }
        );

        it('does not copy on hover or without selection', function() {
            btn.toggle(true);
            var select = btn.copySelectInteraction;
            selectOpts.addCondition.call(select, {type: 'click'});
            select.getFeatures().push(
                new ol.Feature(new ol.geom.Point([0, 0])));
            selectOpts.addCondition.call(select, {type: 'pointermove'});
            expect(moveStub.called).to.be(false);
            expect(select.getFeatures().getLength()).to.be(1);
        });

        it('removes the interaction on destroy', function() {
            btn.toggle(true);
            var select = btn.copySelectInteraction;
            btn.destroy();
            btn = null;
            expect(map.getInteractions().getArray()).to.not.contain(select);
        });
    });
});
