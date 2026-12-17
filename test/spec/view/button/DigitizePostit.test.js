Ext.Loader.syncRequire(['BasiGX.view.button.DigitizePostit']);

describe('BasiGX.view.button.DigitizePostit', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.DigitizePostit).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.button.DigitizePostit');
            expect(inst).to.be.a(BasiGX.view.button.DigitizePostit);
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
        var imgUrl = 'http://example.com/postit.png';

        beforeEach(function() {
            map = new ol.Map({});
            collection = new ol.Collection();
            promptStub = sinon.stub(BasiGX, 'prompt');
            confirmStub = sinon.stub(BasiGX, 'confirm');
            btn = Ext.create('BasiGX.view.button.DigitizePostit', {
                map: map,
                collection: collection,
                postitPictureUrl: imgUrl
            });
        });

        afterEach(function() {
            promptStub.restore();
            confirmStub.restore();
            if (btn) {
                btn.destroy();
                btn = null;
            }
            map.dispose();
        });

        describe('#getPostitImgSrc', function() {
            it('returns the configured url', function() {
                expect(btn.getPostitImgSrc()).to.be(imgUrl);
            });

            it('derives the url from the class path in dev mode', function() {
                btn.setPostitPictureUrl(null);
                var pathStub = sinon.stub(Ext.Loader, 'getPath').returns(
                    'http://host/app/src/view/button/DigitizePostit.js');
                var src = btn.getPostitImgSrc();
                pathStub.restore();
                expect(src).to.be('http://host/app/resources/img/postit.png');
            });

            it('uses the classic folder in production builds', function() {
                btn.setPostitPictureUrl(null);
                var pathStub = sinon.stub(Ext.Loader, 'getPath').returns(
                    'app.js');
                var src = btn.getPostitImgSrc();
                pathStub.restore();
                expect(src).to.be('classic/resources/img/postit.png');
            });
        });

        describe('toggling', function() {
            it('adds an active draw interaction for points', function() {
                btn.toggle(true);
                var draw = btn.drawPostitInteraction;
                expect(draw).to.be.an(ol.interaction.Draw);
                expect(draw.getActive()).to.be(true);
                expect(map.getInteractions().getArray()).to.contain(draw);
            });

            it('styles drawn features and hands a clone over', function() {
                var addStub = sinon.stub(btn, 'handlePostitAdd');
                btn.toggle(true);
                var feat = new ol.Feature(new ol.geom.Point([1, 2]));
                btn.drawPostitInteraction.dispatchEvent({
                    type: 'drawend',
                    feature: feat
                });
                expect(feat.getStyle().getImage().getSrc()).to.be(imgUrl);
                expect(addStub.calledOnce).to.be(true);
                var clone = addStub.firstCall.args[0];
                expect(clone).to.not.be(feat);
                expect(clone.getGeometry().getCoordinates()).to.eql([1, 2]);
                addStub.restore();
            });

            it('ignores drawend events without feature', function() {
                var addStub = sinon.stub(btn, 'handlePostitAdd');
                btn.toggle(true);
                btn.drawPostitInteraction.dispatchEvent({type: 'drawend'});
                expect(addStub.called).to.be(false);
                addStub.restore();
            });

            it('deactivates and stops listening on untoggle', function() {
                var addStub = sinon.stub(btn, 'handlePostitAdd');
                btn.toggle(true);
                btn.toggle(false);
                var draw = btn.drawPostitInteraction;
                expect(draw.getActive()).to.be(false);
                draw.dispatchEvent({
                    type: 'drawend',
                    feature: new ol.Feature(new ol.geom.Point([0, 0]))
                });
                expect(addStub.called).to.be(false);
                addStub.restore();
            });

            it('removes the interaction on destroy', function() {
                btn.toggle(true);
                var draw = btn.drawPostitInteraction;
                btn.destroy();
                btn = null;
                expect(map.getInteractions().getArray()).to.not.contain(draw);
            });
        });

        describe('#handlePostitAdd', function() {
            var feat;

            beforeEach(function() {
                feat = new ol.Feature(new ol.geom.Point([0, 0]));
            });

            it('marks the feature, prompts and untoggles the button',
                function() {
                    // other specs leak postit buttons (e.g. inside the
                    // Redlining container), make sure ours is found first
                    var queryStub = sinon.stub(Ext.ComponentQuery, 'query');
                    queryStub.callThrough();
                    queryStub.withArgs('button[name=postitbutton]').returns(
                        [btn]);
                    btn.toggle(true);
                    btn.handlePostitAdd(feat, 'old');
                    queryStub.restore();
                    expect(feat.get('isPostit')).to.be(true);
                    expect(promptStub.calledOnce).to.be(true);
                    var cfg = promptStub.firstCall.args[1];
                    expect(promptStub.firstCall.args[0]).to.be(
                        'Enter the Post-its text');
                    expect(cfg.value).to.be('old');
                    expect(cfg.multiline).to.be(150);
                    expect(btn.pressed).to.be(false);
                }
            );

            it('removes the feature on cancel', function() {
                collection.push(feat);
                btn.handlePostitAdd(feat);
                promptStub.firstCall.args[1].fn('cancel');
                expect(collection.getLength()).to.be(0);
            });

            it('adds the feature with a text style', function() {
                btn.handlePostitAdd(feat);
                promptStub.firstCall.args[1].fn('ok',
                    'some rather long postit text');
                expect(collection.getArray()).to.eql([feat]);
                var style = feat.getStyle();
                expect(style.getImage().getSrc()).to.be(imgUrl);
                expect(style.getText().getText()).to.be(
                    'some rather long\npostit text');
            });

            it('asks before accepting a too long text', function() {
                btn.setPostitTextMaxLength(5);
                btn.handlePostitAdd(feat);
                promptStub.firstCall.args[1].fn('ok', 'too long text');
                expect(confirmStub.calledOnce).to.be(true);
                expect(collection.getLength()).to.be(0);
                confirmStub.firstCall.args[1].fn('yes');
                expect(collection.getArray()).to.eql([feat]);
                expect(feat.getStyle().getText().getText()).to.be(
                    'too long text');
            });

            it('prompts again if a too long text is rejected', function() {
                btn.setPostitTextMaxLength(5);
                btn.handlePostitAdd(feat);
                promptStub.firstCall.args[1].fn('ok', 'too long text');
                confirmStub.firstCall.args[1].fn('no');
                expect(promptStub.calledTwice).to.be(true);
                expect(promptStub.secondCall.args[1].value).to.be(
                    'too long text');
                expect(collection.getLength()).to.be(0);
            });
        });
    });
});
