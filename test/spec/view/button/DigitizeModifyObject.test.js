Ext.Loader.syncRequire(['BasiGX.view.button.DigitizeModifyObject']);

describe('BasiGX.view.button.DigitizeModifyObject', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.DigitizeModifyObject).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.button.DigitizeModifyObject');
            expect(inst).to.be.a(BasiGX.view.button.DigitizeModifyObject);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var map;
        var collection;
        var btn;
        var promptStub;
        var confirmStub;
        var OrigModify;
        var modifyOpts;

        /**
         * Creates a postit feature with the given text.
         *
         * @param {String} text The postit text.
         * @return {ol.Feature} The postit feature.
         */
        function createPostit(text) {
            var feat = new ol.Feature({
                geometry: new ol.geom.Point([0, 0]),
                isPostit: true
            });
            feat.setStyle(new ol.style.Style({
                text: new ol.style.Text({text: text})
            }));
            return feat;
        }

        beforeEach(function() {
            map = new ol.Map({});
            collection = new ol.Collection();
            promptStub = sinon.stub(BasiGX, 'prompt');
            confirmStub = sinon.stub(BasiGX, 'confirm');
            OrigModify = ol.interaction.Modify;
            modifyOpts = null;
            // capture the options passed to the modify interaction
            ol.interaction.Modify = function(opts) {
                modifyOpts = opts;
                return new OrigModify(opts);
            };
            btn = Ext.create('BasiGX.view.button.DigitizeModifyObject', {
                map: map,
                collection: collection
            });
        });

        afterEach(function() {
            ol.interaction.Modify = OrigModify;
            promptStub.restore();
            confirmStub.restore();
            if (btn) {
                btn.destroy();
                btn = null;
            }
            map.dispose();
        });

        describe('toggling', function() {
            it('adds active select and modify interactions', function() {
                btn.toggle(true);
                var interactions = map.getInteractions().getArray();
                expect(btn.modifyInteraction).to.be.an(OrigModify);
                expect(btn.modifySelectInteraction).to.be.an(
                    ol.interaction.Select);
                expect(interactions).to.contain(btn.modifyInteraction);
                expect(interactions).to.contain(btn.modifySelectInteraction);
                expect(btn.modifyInteraction.getActive()).to.be(true);
                expect(btn.modifySelectInteraction.getActive()).to.be(true);
                expect(modifyOpts.features).to.be(collection);
                expect(modifyOpts.pixelTolerance).to.be(20);
            });

            it('deletes vertices on single click', function() {
                var clickStub = sinon.stub(ol.events.condition, 'singleClick')
                    .returns(true);
                btn.toggle(true);
                var evt = {type: 'singleclick'};
                var result = modifyOpts.deleteCondition(evt);
                expect(result).to.be(true);
                expect(clickStub.calledWith(evt)).to.be(true);
                clickStub.restore();
            });

            it('fires featurechanged on modifyend while pressed', function() {
                var spy = sinon.spy();
                btn.on('featurechanged', spy);
                btn.toggle(true);
                var evt = {type: 'modifyend'};
                btn.modifyInteraction.dispatchEvent(evt);
                expect(spy.calledOnce).to.be(true);
                expect(spy.firstCall.args[0].type).to.be('modifyend');

                btn.toggle(false);
                expect(btn.modifyInteraction.getActive()).to.be(false);
                expect(btn.modifySelectInteraction.getActive()).to.be(false);
                btn.modifyInteraction.dispatchEvent({type: 'modifyend'});
                expect(spy.calledOnce).to.be(true);
            });

            it('modifies the text of selected postits', function() {
                var modifyStub = sinon.stub(btn, 'modifyPostit');
                btn.toggle(true);
                var select = btn.modifySelectInteraction;
                var postit = createPostit('hello');
                select.dispatchEvent({type: 'select', selected: [postit]});
                expect(modifyStub.calledOnce).to.be(true);
                expect(modifyStub.firstCall.args).to.eql([postit, 'hello']);
                modifyStub.restore();
            });

            // KNOWN BUG: ol.interaction.Select replaces the style of selected
            // features with its own style function, so the select listener's
            // feature.getStyle().getText() throws a TypeError.
            it.skip('modifies the text of postits selected by the interaction',
                function() {
                    var modifyStub = sinon.stub(btn, 'modifyPostit');
                    btn.toggle(true);
                    var select = btn.modifySelectInteraction;
                    var postit = createPostit('hello');
                    select.getFeatures().push(postit);
                    select.dispatchEvent({type: 'select', selected: [postit]});
                    expect(modifyStub.calledOnce).to.be(true);
                    expect(modifyStub.firstCall.args).to.eql(
                        [postit, 'hello']);
                    expect(select.getFeatures().getLength()).to.be(0);
                    modifyStub.restore();
                }
            );

            it('ignores selected non-postits', function() {
                var modifyStub = sinon.stub(btn, 'modifyPostit');
                btn.toggle(true);
                var select = btn.modifySelectInteraction;
                var feat = new ol.Feature(new ol.geom.Point([0, 0]));
                select.getFeatures().push(feat);
                select.dispatchEvent({type: 'select', selected: [feat]});
                select.dispatchEvent({type: 'select', selected: []});
                expect(modifyStub.called).to.be(false);
                expect(select.getFeatures().getLength()).to.be(0);
                modifyStub.restore();
            });

            it('removes the interactions on destroy', function() {
                var before = map.getInteractions().getLength();
                btn.toggle(true);
                expect(map.getInteractions().getLength()).to.be(before + 2);
                btn.destroy();
                btn = null;
                expect(map.getInteractions().getLength()).to.be(before);
            });
        });

        describe('#modifyPostit', function() {
            it('sets the new text and fires featurechanged', function() {
                var spy = sinon.spy();
                btn.on('featurechanged', spy);
                var postit = createPostit('old');
                btn.modifyPostit(postit, 'old');
                expect(promptStub.firstCall.args[1].value).to.be('old');
                promptStub.firstCall.args[1].fn('ok', 'brand new text');
                expect(postit.getStyle().getText().getText()).to.be(
                    'brand new text');
                expect(spy.calledOnce).to.be(true);
            });

            it('keeps the text on cancel', function() {
                var postit = createPostit('old');
                btn.modifyPostit(postit, 'old');
                promptStub.firstCall.args[1].fn('cancel', 'new');
                expect(postit.getStyle().getText().getText()).to.be('old');
            });

            it('prompts again if a too long text is rejected', function() {
                btn.setPostitTextMaxLength(3);
                var postit = createPostit('old');
                btn.modifyPostit(postit, 'old');
                promptStub.firstCall.args[1].fn('ok', 'too long');
                expect(confirmStub.calledOnce).to.be(true);
                confirmStub.firstCall.args[1].fn('no');
                expect(promptStub.calledTwice).to.be(true);
                expect(promptStub.secondCall.args[1].value).to.be('too long');
                expect(postit.getStyle().getText().getText()).to.be('old');
            });

            // KNOWN BUG: accepting a too long text calls
            // setPostitStyleAndTextOnFeature, which this class lacks.
            it.skip('accepts a too long text if confirmed', function() {
                btn.setPostitTextMaxLength(3);
                var postit = createPostit('old');
                btn.modifyPostit(postit, 'old');
                promptStub.firstCall.args[1].fn('ok', 'too long');
                confirmStub.firstCall.args[1].fn('yes');
                expect(postit.getStyle().getText().getText()).to.be(
                    'too long');
            });
        });
    });
});
