/**
 * @fantom_flags fixMappingOfEventPrioritiesBetweenFabricAndReact:*
 * @fantom_js_opt *
 */

import '@react-native/fantom/src/setUpDefaultReactNativeEnvironment';
import * as Fantom from '@react-native/fantom';
import * as React from 'react';
import {View} from 'react-native';
import {getFabricUIManager} from 'react-native/Libraries/ReactNative/FabricUIManager';
import {getNodeFromPublicInstance, ReactNativeFeatureFlags} from 'react-native/react-private-interface';

const fixed = ReactNativeFeatureFlags.fixMappingOfEventPrioritiesBetweenFabricAndReact();
const flavor = __DEV__ ? 'dev' : 'prod';

function observe(name, data) {
  console.log('RTLA_FABRIC ' + JSON.stringify({name, data, fixed, flavor}));
}

it('publishes and mounts whole child sets through a reorder and an empty set', () => {
  const root = Fantom.createRoot();
  const snapshots = [];
  const publications = [];
  global.__RTLA_FABRIC_PUBLICATION__ = surface => publications.push(surface);
  try {
    for (const children of [['a', 'b'], ['b', 'a'], []]) {
      Fantom.runTask(() => {
        root.render(children.map(key => <View key={key} testID={key} />));
      });
      snapshots.push(root.getRenderedOutput({props: ['testID']}).toJSX());
    }
  } finally {
    delete global.__RTLA_FABRIC_PUBLICATION__;
  }
  expect(publications).toEqual(Array(3).fill(root.getRootTag()));
  const children = snapshots.map(tree => {
    if (tree == null) return [];
    const views = tree.type === React.Fragment ? React.Children.toArray(tree.props.children) : [tree];
    return views.map(view => view.props.testID);
  });
  expect(children).toEqual([['a', 'b'], ['b', 'a'], []]);
  observe('children', children);
});

it('retains an imperative value until React actually patches the key', () => {
  const root = Fantom.createRoot();
  const ref = React.createRef();
  const observations = [];
  const read = () => {
    observations.push(root.getRenderedOutput({props: ['testID']}).toJSX().props.testID ?? 'reset');
  };
  Fantom.runTask(() => root.render(<View ref={ref} testID="red" />));
  read();
  Fantom.runTask(() => ref.current.setNativeProps({testID: 'blue'}));
  read();
  Fantom.runTask(() => root.render(<View ref={ref} testID="red" nativeID="unrelated" />));
  read();
  Fantom.runTask(() => root.render(<View ref={ref} testID={null} nativeID="unrelated" />));
  read();
  expect(observations).toEqual(['red', 'blue', 'blue', 'reset']);
  observe('props', observations);
});

it('overlays the holder changed by an unpublished clone on the next unrelated patch', () => {
  const root = Fantom.createRoot();
  const ref = React.createRef();
  const ui = getFabricUIManager();
  const observations = [];
  const read = () => {
    observations.push(root.getRenderedOutput({props: ['testID']}).toJSX().props.testID ?? 'reset');
  };
  Fantom.runTask(() => root.render(<View ref={ref} testID="red" />));
  Fantom.runTask(() => ref.current.setNativeProps({testID: 'blue'}));
  read();
  Fantom.runTask(() => {
    // Clone at the React host boundary without submitting the resulting node.
    ui.cloneNodeWithNewProps(getNodeFromPublicInstance(ref.current), {testID: null});
  });
  read();
  Fantom.runTask(() => root.render(<View ref={ref} testID="red" nativeID="unrelated" />));
  read();
  expect(observations).toEqual(['blue', 'blue', 'reset']);
  observe('discard', observations);
});

it('requests update lanes in the order of a queued native gesture pair', () => {
  const root = Fantom.createRoot();
  const ref = React.createRef();
  const ui = getFabricUIManager();
  const observations = [];
  const priorities = {2: 'sync', 8: 'continuous', 32: 'default', 268435456: 'idle'};
  function Fixture() {
    const [value, setValue] = React.useState(0);
    return <View ref={ref} testID={String(value)} onPointerMove={event => {
      const native = ui.unstable_getCurrentEventPriority();
      const lanes = [];
      global.__RTLA_FABRIC_LANE__ = lane => lanes.push(lane);
      try {
        setValue(event.nativeEvent.sample);
      } finally {
        delete global.__RTLA_FABRIC_LANE__;
      }
      expect(lanes).toHaveLength(1);
      observations.push([event.nativeEvent.sample, native, priorities[lanes[0]]]);
    }} />;
  }
  Fantom.runTask(() => root.render(<Fixture />));
  const event = (sample, category) =>
    Fantom.enqueueNativeEvent(ref, 'onPointerMove', {sample}, {category});
  Fantom.runOnUIThread(() => {
    event(1, Fantom.NativeEventCategory.ContinuousStart);
    event(2, Fantom.NativeEventCategory.Unspecified);
  });
  Fantom.runWorkLoop();
  expect(observations).toEqual([[1, 1, 'sync'], fixed ? [2, 2, 'continuous'] : [2, 0, 'default']]);
  expect(ui.unstable_getCurrentEventPriority()).toBe(0);
  expect(root.getRenderedOutput({props: ['testID']}).toJSX()).toEqual(<rn-view testID="2" />);
  observe('events', observations);
});

it('replaces a unique event across other targets but stops at the latest same target', () => {
  const observations = [];
  for (const shareTarget of [false, true]) {
    const root = Fantom.createRoot();
    const a = React.createRef();
    const b = React.createRef();
    const delivered = [];
    const collect = event => delivered.push(event.nativeEvent.sample);
    Fantom.runTask(() => root.render(
      <>
        <View ref={a} onPointerMove={collect} onPointerUp={collect} />
        <View ref={b} onPointerUp={collect} />
      </>,
    ));
    const event = (ref, type, sample) => Fantom.enqueueNativeEvent(ref, type, {sample}, {
      category: Fantom.NativeEventCategory.Continuous, isUnique: true,
    });
    Fantom.runOnUIThread(() => {
      event(a, 'onPointerMove', 1);
      event(shareTarget ? a : b, 'onPointerUp', 2);
      event(a, 'onPointerMove', 3);
    });
    Fantom.runWorkLoop();
    observations.push(delivered);
  }
  expect(observations).toEqual([[3, 2], [1, 2, 3]]);
  observe('queue', observations);
});
