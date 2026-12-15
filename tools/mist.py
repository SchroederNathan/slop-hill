"""Periodic sea fog. Filter a real noise spectrum and fold a curl field into it."""
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates


def standardize(v):
    return (v - v.mean()) / v.std()


def banks(n=72):
    rng = np.random.default_rng(417)
    z, y, x = np.mgrid[:n, :n, :n]
    ijk = np.array([z, y, x], dtype='f4')
    freq = np.fft.fftfreq(n) * n
    k2 = freq[:, None, None]**2 + freq[None, :, None]**2 + freq[None, None, :n // 2 + 1]**2

    def spectrum(k, bandwidth):
        spectrum = np.fft.rfftn(rng.standard_normal(z.shape))
        weight = np.exp(-.5 * ((np.sqrt(k2) - k) / bandwidth)**2)
        return standardize(np.fft.irfftn(spectrum * weight, s=z.shape, axes=(0, 1, 2))).astype('f4')

    def derivative(grid, axis):
        return (np.roll(grid, -1, axis) - np.roll(grid, 1, axis)) * .5

    a, b, c = (spectrum(2, 1.6) for _ in range(3))
    curl = np.array([derivative(c, 1) - derivative(b, 2), derivative(a, 2) - derivative(c, 0),
                     derivative(b, 0) - derivative(a, 1)])
    # Trace backwards in the same periodic velocity field. Successive small
    # steps preserve thin curling filaments around the outside of a bank.
    curl *= 4.85 / curl.std()
    q = ijk.copy()
    warp = lambda src: map_coordinates(src, q, order=1, mode='grid-wrap')
    for _ in range(8):
        q -= np.stack([warp(v) for v in curl]) * .125
    mass = standardize(warp(spectrum(1.7, 1.24) + .39 * spectrum(4.6, 2.2)) + .084 * spectrum(14., 7.))
    wisp = standardize(warp(spectrum(4.6, 2.7) + .48 * spectrum(10., 4.7)) + .16 * spectrum(17.3, 7.5))
    data = np.stack([mass, wisp], axis=-1)
    return np.rint(np.clip(128 + data * 47, 0, 255)).astype('u1')


if __name__ == '__main__':
    data = banks()
    # Boundary gradients should be drawn from the same distribution as
    # internal gradients. The sampler wraps on all three axes.
    for axis in range(3):
        grad = np.abs(data.astype('i2') - np.roll(data, 1, axis))
        edge = grad.take(0, axis=axis).mean(axis=(0, 1)) / grad.mean(axis=(0, 1, 2))
        print('boundary / mean', axis, edge)
        assert np.all((.72 < edge) & (edge < 1.29))
    data.tofile(Path('public/surface/spindrift.bin'))
    print(data.shape, data.nbytes)
