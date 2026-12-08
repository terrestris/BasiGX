Ext.Loader.syncRequire(['BasiGX.util.Namespace']);

describe('BasiGX.util.Namespace', function() {
    var util;
    var oldNamespaces;
    var oldNamespaceUris;

    beforeEach(function() {
        util = BasiGX.util.Namespace;
        oldNamespaces = util.namespaces;
        oldNamespaceUris = util.namespaceUris;
        util.setup({
            topp: 'http://www.openplans.org/topp',
            osm: 'http://openstreetmap.org'
        });
    });

    afterEach(function() {
        util.namespaces = oldNamespaces;
        util.namespaceUris = oldNamespaceUris;
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Namespace).to.not.be(undefined);
        });
    });

    describe('#setup', function() {
        it('stores the namespaces and their reverse lookup', function() {
            expect(util.namespaces.topp)
                .to.be('http://www.openplans.org/topp');
            expect(util.namespaceUris['http://openstreetmap.org'])
                .to.be('osm');
        });
    });

    describe('#namespaceUriFromNamespace', function() {
        it('returns the uri of known namespaces', function() {
            expect(util.namespaceUriFromNamespace('osm'))
                .to.be('http://openstreetmap.org');
        });
        it('returns an empty string for unknown namespaces', function() {
            expect(util.namespaceUriFromNamespace('foo')).to.be('');
        });
    });

    describe('#namespaceFromNamespaceUri', function() {
        it('returns the namespace of known uris', function() {
            expect(util.namespaceFromNamespaceUri(
                'http://www.openplans.org/topp')).to.be('topp');
        });
        it('returns an empty string for unknown uris', function() {
            expect(util.namespaceFromNamespaceUri('http://example.com'))
                .to.be('');
        });
    });

    describe('#namespaceFromFeatureType', function() {
        it('returns the prefix of a qualified name', function() {
            expect(util.namespaceFromFeatureType('topp:states'))
                .to.be('topp');
        });
        it('returns the name itself without prefix', function() {
            expect(util.namespaceFromFeatureType('states')).to.be('states');
        });
        it('handles missing input', function() {
            expect(util.namespaceFromFeatureType()).to.be('');
        });
    });

    describe('#namespaceUriFromFeatureType', function() {
        it('returns the uri of the prefix', function() {
            expect(util.namespaceUriFromFeatureType('osm:roads'))
                .to.be('http://openstreetmap.org');
            expect(util.namespaceUriFromFeatureType('foo:bar')).to.be('');
        });
    });
});
