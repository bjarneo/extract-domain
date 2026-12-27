# Extract domain name from URL

[![Donate](https://img.shields.io/badge/Donate-PayPal-green.svg)](https://www.paypal.com/cgi-bin/webscr?cmd=_s-xclick&hosted_button_id=4JDQMB6MRJXQE&source=url)

This package provides a performant way to extract domain names from URLs. It has no dependencies.

Learn more about [What is a URL](https://developer.mozilla.org/en-US/docs/Learn/Common_questions/What_is_a_URL)

## Supports

-   ESM
-   Node.js
-   Browser

## Usage

### Installation

```bash
$ npm i --save extract-domain
```

### Development

```
# Install bun https://bun.sh/
curl -fsSL https://bun.sh/install | bash


# tests
bun test:watch
```

### API

-   @param {Urls} urls ["https://www.google.com", "https://www.github.com"] or "https://www.google.com"
-   @param {GetDomainOptions} opts `{ tld: true }` permit to get Top Level Domain like `*.co.uk`
-   @returns {Urls | Promise<Urls>} Returns URL(s) or a promise of URL(s) if the `tld` option is being used

ESM import

```js
import extractDomain from 'extract-domain';
```

Examples

```js
const urls = [
    'https://www.npmjs.com/package/extract-domain',
    'http://www.example.com:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
    'http://user:password@example.com:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
    'https://npmjs.com/package/extract-domain',
    'ftp://example.org/resource.txt',
    'http://example.co.uk/',
    'this.is.my@email.com',
];

extractDomain(urls[0]); // npmjs.com

extractDomain(urls); // [ 'npmjs.com', 'example.com', 'example.com', 'npmjs.com', 'example.org', 'co.uk', 'email.com' ]
```

## TLD support

The `tld` option uses the [Public Suffix List](https://publicsuffix.org/), which is a part of this package. It is a file of its own (about 40 kB with gzip) that loads the first time you use the option.

Examples

```js
const url =
    'http://www.example.co.uk:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument';

async function extract(url) {
    console.log(await extractDomain(url, { tld: true }));
    // example.co.uk
}

// Or
extractDomain(url, { tld: true }).then(console.log);
// example.co.uk
```

The promise gives `null` if the host is not a domain that someone can register, like `localhost` or `co.uk`.

To update the list:

```bash
$ npm run update-psl && npm run build
```

## Security

The domain is always from the host that a browser, `fetch` or `new URL()` would connect to. For `http://example.com:80@evil.com/` that is `evil.com`.

If you use it to decide which URLs to trust:

-   Use the `tld` option. Without it, `a.co.uk` and `b.co.uk` are both `co.uk`.
-   Check the scheme too. The domain of `javascript://example.com/%0Aalert(1)` is `example.com`.
-   Give it the exact string that you will open, after you have added things like `https://`.

## Tests

```bash
$ bun test
```

## Coding style

```bash
$ bun pretty
```

## Benchmark

```bash
$ bun benchmark
```

## Contribution

Contributions are appreciated.

## License

MIT-licensed. See LICENSE.

The data in `public-suffix-list.js` is from the Public Suffix List and has the [MPL 2.0](https://mozilla.org/MPL/2.0/) license.
