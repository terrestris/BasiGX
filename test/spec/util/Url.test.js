Ext.Loader.syncRequire(['BasiGX.util.Url']);

describe('BasiGX.util.Url', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Url).to.not.be(undefined);
        });
    });

    describe('#setQueryParam', function() {
        it('adds the given query param', function() {
            var url = 'http://example.com';
            var paramKey = 'foo';
            var paramValue = 'bar';
            var newUrl = BasiGX.util.Url.setQueryParam(url, paramKey, paramValue);
            expect(newUrl).to.equal('http://example.com/?foo=bar');
        });
        it('replaces an existing query param', function() {
            var newUrl = BasiGX.util.Url.setQueryParam(
                'http://example.com/path?foo=1&baz=2', 'foo', 'bar'
            );
            expect(newUrl).to.equal('http://example.com/path?foo=bar&baz=2');
        });
    });

    describe('#getParamValue', function() {
        it('returns the decoded value of a param', function() {
            var url = 'http://example.com/?a=1&b=hello%20world#c=3';
            expect(BasiGX.util.Url.getParamValue('a', url)).to.be('1');
            expect(BasiGX.util.Url.getParamValue('b', url))
                .to.be('hello world');
        });
        it('ignores params in the hash', function() {
            var url = 'http://example.com/?a=1#c=3';
            expect(BasiGX.util.Url.getParamValue('c', url)).to.be(undefined);
        });
        it('returns undefined for missing params', function() {
            var url = 'http://example.com/?a=1';
            expect(BasiGX.util.Url.getParamValue('b', url)).to.be(undefined);
        });
        it('uses the current location without url', function() {
            expect(BasiGX.util.Url.getParamValue('surely-not-there'))
                .to.be(undefined);
        });
    });

    describe('#isUrl', function() {
        it('accepts http and https URLs', function() {
            expect(BasiGX.util.Url.isUrl('http://example.com')).to.be(true);
            expect(BasiGX.util.Url.isUrl('https://example.com')).to.be(true);
        });
        it('rejects other strings', function() {
            expect(BasiGX.util.Url.isUrl('ftp://example.com')).to.be(false);
            expect(BasiGX.util.Url.isUrl('example.com')).to.be(false);
            expect(BasiGX.util.Url.isUrl('/relative/path')).to.be(false);
        });
    });

    describe('URLs of the current location', function() {
        var loc = window.location;
        var origin = loc.protocol + '//' + loc.host;

        it('#getCurrentAppUrl returns the url without query', function() {
            expect(BasiGX.util.Url.getCurrentAppUrl())
                .to.be(origin + loc.pathname + '?');
        });
        it('#getProjectBaseUrl returns the origin', function() {
            expect(BasiGX.util.Url.getProjectBaseUrl()).to.be(origin + '/');
        });
        it('#getWebProjectBaseUrl returns the first path segment',
            function() {
                var got = BasiGX.util.Url.getWebProjectBaseUrl();
                var firstSegment = loc.pathname.match(/^\/[\w-]*\/?/)[0];
                expect(got).to.be(origin + firstSegment);
                expect(got.indexOf(origin)).to.be(0);
            }
        );
    });
});
