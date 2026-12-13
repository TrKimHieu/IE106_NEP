from flow_full import assistant, borrow, creating, feed, layouts


def run(r):
    borrow(r)
    for part in (creating, assistant, feed, layouts):
        if r.section(part.__name__):
            with r.optional(part.__name__):
                part(r)
