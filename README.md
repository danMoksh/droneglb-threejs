drone scrollytelling project logs

problem: 3d model disappearing on hot reload
what we learnt: react three fiber caches usegltf scenes globally. mutating mesh positions in a useeffect means hot reloads will read the mutated positions. we must explicitly define and save origpos and origrot to the meshs userdata to guarantee safe resets during re-renders.

problem: flight path feeling jerky and stopping mid-air during scroll
what we learnt: gsap timelines using absolute start times create dead zones where no animation happens. to make scroll-driven animations feel buttery smooth, all calls must chain continuously without gaps, and using continuous eases creates fluid transitions between banks and rolls. 

problem: drone shrinking to an invisible, microscopic size
what we learnt: recursive bounding box math is dangerous. calculating the autoscale bounding box on a scene that was already exploded by a previous render results in a massive bounding box, which crushes the scale down to a microscopic size. always snap meshes back to their unexploded origpos before computing bounding boxes.

problem: gsap breaking and crashing the canvas entirely
what we learnt: three.js vector normalization on a zero vector can yield nan vectors. if an empty mesh attempts to explode from itself, it generates nan vectors, crashing gsap animations. always validate vector math with isnan before applying scalar multiplications.

problem: hot-reloads destroying the gsap timeline start point
what we learnt: gsap reads the current property value at the exact moment the timeline is created. if the user is scrolled halfway down the page during a hot-reload, the timeline will use that mid-flight position as the new origin. explicitly resetting positions to zero on the animated group before creating the timeline prevents scroll-state pollution.
