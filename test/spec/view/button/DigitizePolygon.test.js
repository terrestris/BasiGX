Ext.Loader.syncRequire(['BasiGX.view.button.DigitizePolygon']);

describe('BasiGX.view.button.DigitizePolygon', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.DigitizePolygon).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var btn = Ext.create('BasiGX.view.button.DigitizePolygon');
            expect(btn).to.be.a(BasiGX.view.button.DigitizePolygon);
            // teardown
            btn.destroy();
        });
    });
    describe('Behaviour', function() {
        var map;
        var btn;
        var captured;
        var OrigDraw;

        beforeEach(function() {
            map = new ol.Map({});
            captured = [];
            OrigDraw = ol.interaction.Draw;
            // capture the options passed to the draw interaction
            ol.interaction.Draw = function(opts) {
                captured.push(opts);
                return new OrigDraw(opts);
            };
        });

        afterEach(function() {
            ol.interaction.Draw = OrigDraw;
            if (btn) {
                btn.destroy();
                btn = null;
            }
            map.dispose();
        });

        /**
         * Returns the draw interactions currently added to the map.
         *
         * @return {ol.interaction.Draw[]} The draw interactions.
         */
        function getDrawInteractions() {
            return Ext.Array.filter(map.getInteractions().getArray(),
                function(i) {
                    return i instanceof OrigDraw;
                }
            );
        }

        it('creates an active draw interaction on the collection', function() {
            var collection = new ol.Collection();
            btn = Ext.create('BasiGX.view.button.DigitizePolygon', {
                map: map,
                collection: collection
            });
            btn.toggle(true);
            var draws = getDrawInteractions();
            expect(draws).to.have.length(1);
            expect(draws[0].getActive()).to.be(true);
            expect(captured[0].type).to.be('Polygon');
            expect(captured[0].features).to.be(collection);
            expect(captured[0].source).to.be(undefined);
        });

        it('draws into the layer source and supports multi', function() {
            var layer = new ol.layer.Vector({source: new ol.source.Vector()});
            btn = Ext.create('BasiGX.view.button.DigitizePolygon', {
                map: map,
                layer: layer,
                multi: true
            });
            btn.toggle(true);
            expect(captured[0].type).to.be('MultiPolygon');
            expect(captured[0].source).to.be(layer.getSource());
        });

        it('reuses and deactivates the interaction on untoggle', function() {
            btn = Ext.create('BasiGX.view.button.DigitizePolygon', {
                map: map,
                collection: new ol.Collection()
            });
            btn.toggle(true);
            btn.toggle(false);
            var draws = getDrawInteractions();
            expect(draws).to.have.length(1);
            expect(draws[0].getActive()).to.be(false);
            btn.toggle(true);
            expect(getDrawInteractions()).to.have.length(1);
            expect(draws[0].getActive()).to.be(true);
        });

        it('removes the interaction on destroy', function() {
            btn = Ext.create('BasiGX.view.button.DigitizePolygon', {
                map: map,
                collection: new ol.Collection()
            });
            btn.toggle(true);
            btn.destroy();
            btn = null;
            expect(getDrawInteractions()).to.have.length(0);
        });
    });
});
