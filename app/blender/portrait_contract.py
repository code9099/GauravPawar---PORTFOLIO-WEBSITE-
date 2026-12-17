"""Validate V2 shape-key layout before reviewing an owner-authored GLB."""
from pathlib import Path
import sys

CHANNELS = {
    stem + side
    for stem in ('blink', 'squint', 'browOuterUp', 'browDown', 'cheekSquint', 'smile', 'noseWrinkle')
    for side in ('Left', 'Right')
} | {'browInnerUp', 'mouthPucker', 'mouthFunnel', 'jawOpen'}


def check_shapes(model):
    found = set()
    for mesh in model['meshes']:
        names = mesh.get('extras', {}).get('targetNames', [])
        if not CHANNELS.intersection(names):
            continue
        if len(names) != len(set(names)):
            raise ValueError('Duplicate morph labels within one mesh')
        for primitive in mesh['primitives']:
            targets = primitive.get('targets', [])
            if len(names) != len(targets):
                raise ValueError('Shape labels and targets disagree')
            base = model['accessors'][primitive['attributes']['POSITION']]
            for name, target in zip(names, targets):
                if name not in CHANNELS:
                    continue
                delta = model['accessors'][target['POSITION']]
                if delta['count'] != base['count'] or delta['type'] != 'VEC3':
                    raise ValueError(f'Invalid displacement layout for {name}')
                if delta.get('min') == delta.get('max') == [0, 0, 0]:
                    raise ValueError(f'Empty displacement for {name}')
                found.add(name)
    if CHANNELS - found:
        raise ValueError(f'Missing controls {sorted(CHANNELS - found)}')


if __name__ == '__main__':
    from export import validate
    check_shapes(validate(Path(sys.argv[1])))
    print('GLB structure and 18 facial channels present. Review movement in browser.')
