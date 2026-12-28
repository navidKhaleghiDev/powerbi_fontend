# REACT BEST PRACTICES

These are the coding practice that we should have when we write the react code in our application

## React + typescript

### RULE ONE

when we add new component and this component has the props and this props has type the type name just if possible should be the props we do not need to have the name like this also denote that if that type was not exported in action

**Incorrect:**

```typescript
interface ComponentProps {}
function Component(Props:ComponentProps) {

  return (
    <div>
    </div>
  )
}

```

**correct:**

```typescript
interface PropsType {}
function Component(Props:PropsType) {

  return (
    <div>
    </div>
  )
}

```

## Task Done and finish

every time that a task i done and finished you should have check the pre-commit and pre-push in action.
