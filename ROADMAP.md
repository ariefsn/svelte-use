# Roadmap

Ideas for future releases. There are no dates, and plans can change. Want to build one of these, or need something that is not listed? Please [open an issue](https://github.com/ariefsn/svelte-use/issues) first so we can agree on the API.

## Planned

| Composable           | What it would do                                            |
| -------------------- | ----------------------------------------------------------- |
| `useFloating`        | Position tooltips, dropdowns and popovers                   |
| `useSortable`        | Reorder a list by dragging, with keyboard and touch support |
| `useResizable`       | Resize panels and sidebars by dragging                      |
| `useLiveAnnouncer`   | Announce messages to screen readers through `aria-live`     |
| `useRovingFocus`     | Arrow-key navigation in menus, tabs and toolbars            |
| `useScrollSpy`       | Track which section is in view, for a table of contents     |
| `useEventBus`        | Typed events between components                             |
| `useElementOverflow` | Detect when content is cut off                              |
| `useDateFormat`      | Reactive date formatting with `Intl`                        |

## Maybe

These have narrower uses. Open an issue if you need one.

| Composable                        | What it would do                                                              |
| --------------------------------- | ----------------------------------------------------------------------------- |
| `useWebWorker`                    | Talk to your own worker file. `useWebWorkerFn` already runs a single function |
| `usePointerLock`                  | Lock the pointer, for games and 3D views                                      |
| `usePerformanceObserver`          | Observe performance metrics                                                   |
| `usePreferredReducedTransparency` | Follow the OS setting. `useMediaQuery` already covers it                      |

## Planned for 2.0

- Remove `useTimestamp`. It is an alias of `useNow`.
